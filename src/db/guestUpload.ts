import type { SupabaseClient } from '@supabase/supabase-js';
import type { KeoDb } from './localDb';
import { mergeIncoming } from './merge';
import { GUEST, ROW_KEY, TABLE_NAMES, type LocalRow, type Owner, type TableName, type TableRows } from './types';

/** The slice of Supabase the upload needs, so tests can swap in an in-memory fake. */
export interface RemoteStore {
  /** The account's existing rows in `table` whose first key column is one of `ids`. */
  fetch<T extends TableName>(table: T, ids: string[]): Promise<TableRows[T][]>;
  /** Inserts or overwrites rows for the signed-in user (review_log: insert, skipping existing ids). */
  upsert<T extends TableName>(table: T, rows: TableRows[T][]): Promise<void>;
}

const CHUNK = 200;
const chunks = <X>(xs: X[]) =>
  Array.from({ length: Math.ceil(xs.length / CHUNK) }, (_, i) => xs.slice(i * CHUNK, (i + 1) * CHUNK));

export function supabaseRemote(client: SupabaseClient, userId: string): RemoteStore {
  return {
    async fetch(table, ids) {
      const out: TableRows[typeof table][] = [];
      for (const part of chunks(ids)) {
        const { data, error } = await client
          .from(table)
          .select('*')
          .eq('user_id', userId)
          .in(ROW_KEY[table][0] as string, part);
        if (error) throw new Error(`${table}: ${error.message}`);
        out.push(...(data as TableRows[typeof table][]));
      }
      return out;
    },
    async upsert(table, rows) {
      const onConflict = ['user_id', ...ROW_KEY[table]].join(',');
      for (const part of chunks(rows)) {
        const payload = part.map((r) => ({ ...r, user_id: userId }));
        const { error } =
          table === 'review_log'
            ? await client.from(table).upsert(payload, { onConflict: 'id', ignoreDuplicates: true })
            : await client.from(table).upsert(payload, { onConflict });
        if (error) throw new Error(`${table}: ${error.message}`);
      }
    },
  };
}

const strip = <T extends TableName>({ owner: _owner, ...row }: LocalRow<T>) => row as unknown as TableRows[T];

/** True when this device holds progress made as a guest. */
export async function hasGuestData(db: KeoDb): Promise<boolean> {
  for (const table of TABLE_NAMES) if ((await db.table(table).where('owner').equals(GUEST).count()) > 0) return true;
  return false;
}

export type UploadSummary = Record<TableName, number>;

/**
 * Moves progress made as a guest into the signed-in account, table by table in chunks. For each chunk:
 *  1. the guest rows are merged with what the account already has (see mergeIncoming) and written to
 *     Supabase in one request (one statement, so it lands entirely or not at all);
 *  2. straight after, the same local rows are re-owned by the user, merged the same way with any rows
 *     the user already had on this device.
 * A failure leaves the remaining guest rows in place for the next sign-in to retry. Because each
 * chunk is handed over as soon as it's uploaded, a retry never re-adds daily counters that already
 * made it. A Web Lock keeps two tabs from uploading at once.
 */
export async function uploadGuestProgress(db: KeoDb, remote: RemoteStore, userId: Owner): Promise<UploadSummary> {
  const run = async () => {
    const summary = Object.fromEntries(TABLE_NAMES.map((t) => [t, 0])) as UploadSummary;
    for (const table of TABLE_NAMES) {
      const all = (await db.table(table).where('owner').equals(GUEST).toArray()) as LocalRow<typeof table>[];
      for (const part of chunks(all)) {
        await uploadChunk(db, remote, userId, table, part);
        summary[table] += part.length;
      }
    }
    return summary;
  };
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? locks.request('keo:guest-upload', run) : run();
}

async function uploadChunk<T extends TableName>(
  db: KeoDb,
  remote: RemoteStore,
  userId: Owner,
  table: T,
  rows: LocalRow<T>[],
) {
  const plain = rows.map(strip);
  const keyCol = ROW_KEY[table][0];
  // review_log can skip the read: the server ignores ids it already has.
  if (table !== 'review_log') {
    const ids = [...new Set(plain.map((r) => String((r as unknown as Record<string, unknown>)[keyCol])))];
    const toWrite = mergeIncoming(table, plain, await remote.fetch(table, ids));
    if (toWrite.length) await remote.upsert(table, toWrite);
  } else {
    await remote.upsert(table, plain);
  }

  const t = db.table(table);
  await db.transaction('rw', t, async () => {
    if (table === 'review_log') {
      // Keyed by id alone, so these are the same records: re-own them in place.
      await t.bulkPut(rows.map((r) => ({ ...r, owner: userId })));
      return;
    }
    const mine = (await t.bulkGet(plain.map((r) => localKey(table, userId, r)))) as (LocalRow<T> | undefined)[];
    const merged = mergeIncoming(table, plain, mine.filter((r): r is LocalRow<T> => !!r).map(strip));
    await t.bulkPut(merged.map((r) => ({ ...r, owner: userId })));
    await t.bulkDelete(plain.map((r) => localKey(table, GUEST, r)));
  });
}

/** The Dexie primary key of a row: [owner, ...key columns]. */
function localKey<T extends TableName>(table: T, owner: Owner, row: TableRows[T]): string[] {
  return [owner, ...ROW_KEY[table].map((k) => String((row as unknown as Record<string, unknown>)[k]))];
}

/** Number of rows per table, e.g. for a toast. */
export function describeSummary(summary: UploadSummary): string {
  const parts: string[] = [];
  if (summary.lesson_progress)
    parts.push(`${summary.lesson_progress} lesson${summary.lesson_progress === 1 ? '' : 's'}`);
  if (summary.card_states) parts.push(`${summary.card_states} card${summary.card_states === 1 ? '' : 's'}`);
  if (summary.submissions) parts.push(`${summary.submissions} solution${summary.submissions === 1 ? '' : 's'}`);
  if (summary.review_log) parts.push(`${summary.review_log} review${summary.review_log === 1 ? '' : 's'}`);
  return parts.length ? parts.join(', ') : 'your progress';
}
