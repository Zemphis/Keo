import Dexie, { type Table } from 'dexie';
import { DEFAULT_DAILY_GOAL } from '../progress/goal';
import type { LocalRow } from './types';

/**
 * The on-device copy of the user's progress (IndexedDB via Dexie). Every row carries an `owner`:
 * the signed-in user's id, or 'guest'. Guests only ever have this copy; signed-in users get it as a
 * fast local cache that Phase 7's sync engine keeps in step with Supabase.
 */
export class KeoDb extends Dexie {
  card_states!: Table<LocalRow<'card_states'>, [string, string]>;
  lesson_progress!: Table<LocalRow<'lesson_progress'>, [string, string]>;
  submissions!: Table<LocalRow<'submissions'>, [string, string, string]>;
  review_log!: Table<LocalRow<'review_log'>, string>;
  daily_stats!: Table<LocalRow<'daily_stats'>, [string, string]>;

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
  }
}

let shared: KeoDb | null = null;

/** The app's database, opened on first use. */
export function localDb(): KeoDb {
  shared ??= new KeoDb();
  return shared;
}
