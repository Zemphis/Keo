// The sync engine: pushes a signed-in owner's outbox to Supabase and pulls what other devices changed.
//
//  Push   Row entries send the row as it is now (the server keeps the newer one, see incomingWins); increments to
//         daily counters go through apply_daily_deltas(), which applies each id once. An entry is removed only
//         after its batch landed, so a failed push is simply retried.
//  Pull   Per table, rows whose server synced_at is after the last cursor (minus a minute, for writes whose
//         transaction committed late). Merging is idempotent, so the overlap is harmless:
//           - mutable rows: incomingWins against the local row; a pulled row that wins drops the local entry.
//           - review_log: append-only, so rows are simply added.
//           - daily_stats: the server's counters plus the increments still waiting in this device's outbox.
//
// Push and pull hold a Web Lock per owner, shared with undo, so tabs don't sync at the same time.
import type { KeoDb } from '../db/localDb';
import { incomingWins } from '../db/merge';
import {
  DAILY_COUNTERS,
  ROW_KEY,
  ROW_TABLES,
  TABLE_NAMES,
  type LocalRow,
  type OutboxEntry,
  type Owner,
  type RowTable,
  type TableName,
  type TableRows,
} from '../db/types';
import { entriesFor, type DeltaEntry, type RowEntry } from './outbox';

export type Pulled<T extends TableName> = TableRows[T] & { synced_at: string };

/** The server side of sync, so tests can use an in-memory fake. */
export interface SyncRemote {
  /** Upserts rows for the signed-in user (review_log: insert, skipping ids it already has). */
  upsert<T extends RowTable>(table: T, rows: TableRows[T][]): Promise<void>;
  applyDailyDeltas(deltas: DeltaEntry[]): Promise<void>;
  /** Rows with synced_at after `since` (all when null), oldest first, at most `limit`. */
  pullSince<T extends TableName>(table: T, since: string | null, limit: number): Promise<Pulled<T>[]>;
}

const PUSH_BATCH = 200;
const DELTA_BATCH = 500;
export const PULL_PAGE = 1000;
/** How far before the cursor each pull starts again. */
export const PULL_OVERLAP_MS = 60_000;

const chunks = <X>(xs: X[], n: number) =>
  Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, (i + 1) * n));

const strip = <T extends TableName>(row: LocalRow<T> | Pulled<T>): TableRows[T] => {
  const { owner: _o, synced_at: _s, user_id: _u, ...plain } = row as unknown as Record<string, unknown>;
  return plain as unknown as TableRows[T];
};

const keyOf = <T extends TableName>(table: T, row: TableRows[T]) =>
  ROW_KEY[table].map((k) => String((row as unknown as Record<string, unknown>)[k]));

/** Runs `fn` while holding this owner's sync lock (across tabs where Web Locks exist). */
export async function withSyncLock<T>(owner: Owner, fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? locks.request(`keo:sync:${owner}`, fn) : fn();
}

/** Pushes the owner's outbox. Returns how many entries were sent. Call under withSyncLock. */
export async function pushOutbox(db: KeoDb, remote: SyncRemote, owner: Owner): Promise<number> {
  const entries = await db.outbox.where('owner').equals(owner).sortBy('seq');
  let sent = 0;

  for (const table of ROW_TABLES) sent += await pushRows(db, remote, owner, table, entries);

  const deltas = entries.filter((e): e is DeltaEntry => e.kind === 'delta');
  for (const part of chunks(deltas, DELTA_BATCH)) {
    await remote.applyDailyDeltas(part);
    await db.outbox.bulkDelete(part.map((e) => e.seq!));
    sent += part.length;
  }
  return sent;
}

async function pushRows<T extends RowTable>(
  db: KeoDb,
  remote: SyncRemote,
  owner: Owner,
  table: T,
  entries: OutboxEntry[],
): Promise<number> {
  const marks = entries.filter((e): e is RowEntry => e.kind === 'row' && e.table === table);
  for (const part of chunks(marks, PUSH_BATCH)) {
    // review_log is keyed by id alone; the other tables by [owner, ...key].
    const keys = part.map((e) => (table === 'review_log' ? e.pk[0] : [owner, ...e.pk]));
    const rows = (await db.table(table).bulkGet(keys)) as (LocalRow<T> | undefined)[];
    const present = rows.filter((r): r is LocalRow<T> => !!r && r.owner === owner).map((r) => strip<T>(r));
    if (present.length) await remote.upsert(table, present);
    // Entries for rows deleted since (e.g. an undone review) just go.
    await db.outbox.bulkDelete(part.map((e) => e.seq!));
  }
  return marks.length;
}

/** Pulls changes from other devices into the local copy. Returns how many rows came in. Call under withSyncLock. */
export async function pullChanges(db: KeoDb, remote: SyncRemote, owner: Owner): Promise<number> {
  let received = 0;
  for (const table of TABLE_NAMES) {
    const saved = await db.sync_state.get([owner, table]);
    let since = saved ? new Date(Date.parse(saved.cursor) - PULL_OVERLAP_MS).toISOString() : null;
    let cursor = saved?.cursor ?? null;
    for (;;) {
      const rows = await remote.pullSince(table, since, PULL_PAGE);
      if (!rows.length) break;
      await applyPulled(db, owner, table, rows);
      received += rows.length;
      const last = rows[rows.length - 1].synced_at;
      if (!cursor || Date.parse(last) > Date.parse(cursor)) cursor = last;
      await db.sync_state.put({ owner, table, cursor });
      if (rows.length < PULL_PAGE || last === since) break;
      since = last;
    }
  }
  return received;
}

async function applyPulled<T extends TableName>(db: KeoDb, owner: Owner, table: T, pulled: Pulled<T>[]) {
  const t = db.table(table);
  await db.transaction('rw', [t, db.outbox], async () => {
    if (table === 'review_log') {
      await t.bulkPut(pulled.map((r) => ({ ...strip(r), owner })));
      return;
    }
    if (table === 'daily_stats') {
      for (const r of pulled as unknown as Pulled<'daily_stats'>[]) {
        const server = strip(r) as TableRows['daily_stats'];
        const pending = (await entriesFor(db, owner, 'daily_stats', server.day).toArray()).filter(
          (e): e is DeltaEntry => e.kind === 'delta',
        );
        await t.put({ ...withPending(server, pending), owner });
      }
      return;
    }
    for (const r of pulled) {
      const incoming = strip(r);
      const key = keyOf(table, incoming);
      const local = (await t.get([owner, ...key])) as LocalRow<T> | undefined;
      if (local && !incomingWins(table, incoming, strip(local))) continue;
      await t.put({ ...incoming, owner });
      // The local change lost (or there was none): nothing of it is left to push.
      await entriesFor(db, owner, table, key.join('|')).delete();
    }
  });
}

/** A day's counters as the server has them, plus the increments this device hasn't pushed yet. */
export function withPending(server: TableRows['daily_stats'], pending: DeltaEntry[]): TableRows['daily_stats'] {
  const out = { ...server, goal_met: !!server.goal_met };
  for (const d of pending) {
    for (const c of DAILY_COUNTERS)
      out[c] = d.mode === 'max' ? Math.max(out[c], d.counters[c]) : out[c] + d.counters[c];
    out.goal_met ||= d.goal_met || (d.goal !== null && out.xp >= d.goal);
  }
  return out;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
}

/** Push, then pull, under the owner's sync lock. */
export function syncOnce(db: KeoDb, remote: SyncRemote, owner: Owner): Promise<SyncResult> {
  return withSyncLock(owner, async () => {
    const pushed = await pushOutbox(db, remote, owner);
    const pulled = await pullChanges(db, remote, owner);
    return { pushed, pulled };
  });
}
