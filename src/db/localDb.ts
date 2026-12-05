import Dexie, { type Table } from 'dexie';
import { DEFAULT_DAILY_GOAL } from '../progress/goal';
import { rowKey } from './merge';
import {
  DAILY_COUNTERS,
  GUEST,
  ROW_KEY,
  ROW_TABLES,
  type DailyStatsRow,
  type LocalRow,
  type OutboxEntry,
  type SyncCursor,
} from './types';

/**
 * The on-device copy of the user's progress (IndexedDB via Dexie). Every row carries an `owner`:
 * the signed-in user's id, or 'guest'. Guests only ever have this copy; for signed-in users it is the
 * working copy, and the sync engine (src/sync) pushes its outbox to Supabase and pulls other devices' changes.
 */
export class KeoDb extends Dexie {
  card_states!: Table<LocalRow<'card_states'>, [string, string]>;
  lesson_progress!: Table<LocalRow<'lesson_progress'>, [string, string]>;
  submissions!: Table<LocalRow<'submissions'>, [string, string, string]>;
  review_log!: Table<LocalRow<'review_log'>, string>;
  daily_stats!: Table<LocalRow<'daily_stats'>, [string, string]>;
  outbox!: Table<OutboxEntry, number>;
  sync_state!: Table<SyncCursor, [string, string]>;

  constructor(name = 'keo') {
    super(name);
    this.version(1).stores({
      card_states: '[owner+card_id], owner, [owner+due]',
      lesson_progress: '[owner+lesson_id], owner',
      submissions: '[owner+problem_id+language], owner',
      review_log: 'id, owner, [owner+card_id]',
      daily_stats: '[owner+day], owner',
    });
    // Phase 5: review history by time, for today's review counts and the stats page.
    this.version(2).stores({
      review_log: 'id, owner, [owner+card_id], [owner+review]',
    });
    // Phase 6: submissions carry the current attempt's hints and give-up (no new indexes).
    this.version(3)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('submissions')
          .toCollection()
          .modify((row: { hints_used?: number; gave_up_at?: string | null }) => {
            row.hints_used ??= 0;
            row.gave_up_at ??= null;
          }),
      );
    // Phase 7: days remember whether the goal was met (judged against the default goal for days before this).
    this.version(4)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('daily_stats')
          .toCollection()
          .modify((row: { xp: number; goal_met?: boolean }) => {
            row.goal_met ??= row.xp >= DEFAULT_DAILY_GOAL;
          }),
      );
    // Phase 7: the sync outbox and pull cursors. Signed-in users' progress from before sync existed was never
    // uploaded, so all of it goes into the outbox: rows as they are, days as 'max' increments (some of a day may
    // already be on the server from the guest upload, so adding would count it twice).
    this.version(5)
      .stores({
        outbox: '++seq, owner, [owner+table+key]',
        sync_state: '[owner+table]',
      })
      .upgrade(async (tx) => {
        const entries: OutboxEntry[] = [];
        for (const table of ROW_TABLES) {
          const rows = (await tx.table(table).toArray()) as LocalRow<typeof table>[];
          for (const row of rows)
            if (row.owner !== GUEST)
              entries.push({
                owner: row.owner,
                kind: 'row',
                table,
                key: rowKey(table, row),
                pk: ROW_KEY[table].map((k) => String((row as unknown as Record<string, unknown>)[k])),
              });
        }
        const days = (await tx.table('daily_stats').toArray()) as LocalRow<'daily_stats'>[];
        for (const d of days) if (d.owner !== GUEST) entries.push(wholeDay(d.owner, d, 'max'));
        await tx.table('outbox').bulkAdd(entries);
      });
  }
}

/** An increment that carries a whole day's counters. */
export function wholeDay(owner: string, d: DailyStatsRow, mode: 'add' | 'max'): OutboxEntry {
  return {
    owner,
    kind: 'delta',
    table: 'daily_stats',
    key: d.day,
    id: crypto.randomUUID(),
    mode,
    counters: Object.fromEntries(DAILY_COUNTERS.map((c) => [c, d[c]])) as Record<
      (typeof DAILY_COUNTERS)[number],
      number
    >,
    goal: null,
    goal_met: !!d.goal_met,
  };
}

/** Every progress table plus the outbox: the scope for any transaction that changes progress. */
export const progressScope = (db: KeoDb) => [
  db.card_states,
  db.lesson_progress,
  db.submissions,
  db.review_log,
  db.daily_stats,
  db.outbox,
];

/** Removes everything this device holds for `owner`: progress, unsent changes and sync cursors. */
export async function deleteOwnerData(db: KeoDb, owner: string) {
  await db.transaction('rw', [...progressScope(db), db.sync_state], async () => {
    for (const t of [...progressScope(db), db.sync_state]) await t.where('owner').equals(owner).delete();
  });
}

let shared: KeoDb | null = null;

/** The app's database, opened on first use. */
export function localDb(): KeoDb {
  shared ??= new KeoDb();
  return shared;
}
