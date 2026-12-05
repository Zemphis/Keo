// Recording local changes for the sync engine. Every write that changes progress calls one of these inside its
// IndexedDB transaction (scope: progressScope), so the change and its outbox entry land together.
import type { KeoDb } from '../db/localDb';
import { rowKey } from '../db/merge';
import {
  DAILY_COUNTERS,
  GUEST,
  ROW_KEY,
  type DailyCounterName,
  type OutboxEntry,
  type Owner,
  type RowTable,
  type TableRows,
} from '../db/types';

export type RowEntry = Extract<OutboxEntry, { kind: 'row' }>;
export type DeltaEntry = Extract<OutboxEntry, { kind: 'delta' }>;

const pkOf = <T extends RowTable>(table: T, row: TableRows[T]) =>
  ROW_KEY[table].map((k) => String((row as unknown as Record<string, unknown>)[k]));

/** The outbox entries for one row (or one day). */
export const entriesFor = (db: KeoDb, owner: Owner, table: string, key: string) =>
  db.outbox.where('[owner+table+key]').equals([owner, table, key]);

/**
 * Notes that these rows changed. An older entry for the same row is replaced by a new one (a new seq), so a push
 * already in flight for the old one can't remove the new change by mistake.
 */
export async function markChanged<T extends RowTable>(db: KeoDb, owner: Owner, table: T, rows: TableRows[T][]) {
  if (owner === GUEST || !rows.length) return;
  for (const row of rows) {
    const key = rowKey(table, row);
    await entriesFor(db, owner, table, key).delete();
    await db.outbox.add({ owner, kind: 'row', table, key, pk: pkOf(table, row) });
  }
}

/** Queues an increment to a day's counters. Returns its id (null for a guest, who has no outbox). */
export async function queueDailyDelta(
  db: KeoDb,
  owner: Owner,
  day: string,
  add: Partial<Record<DailyCounterName, number>>,
  goal: number,
  goalMet: boolean,
): Promise<string | null> {
  if (owner === GUEST) return null;
  const id = crypto.randomUUID();
  await db.outbox.add({
    owner,
    kind: 'delta',
    table: 'daily_stats',
    key: day,
    id,
    mode: 'add',
    counters: Object.fromEntries(DAILY_COUNTERS.map((c) => [c, add[c] ?? 0])) as Record<DailyCounterName, number>,
    goal,
    goal_met: goalMet,
  });
  return id;
}

/** Changes not yet pushed for `owner`. */
export const pendingCount = (db: KeoDb, owner: Owner) => db.outbox.where('owner').equals(owner).count();
