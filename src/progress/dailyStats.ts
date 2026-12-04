import type { KeoDb } from '../db/localDb';
import type { DailyStatsRow, Owner } from '../db/types';

export type DailyCounters = Pick<DailyStatsRow, 'xp' | 'reviews' | 'new_cards' | 'lessons_completed' | 'seconds'>;

/** Adds to a day's counters (creating the row if needed). Call inside a transaction that includes daily_stats. */
export async function addToDailyStats(
  db: KeoDb,
  owner: Owner,
  day: string,
  add: Partial<DailyCounters>,
  iso: string,
): Promise<void> {
  const row = await db.daily_stats.get([owner, day]);
  await db.daily_stats.put({
    owner,
    day,
    xp: (row?.xp ?? 0) + (add.xp ?? 0),
    reviews: (row?.reviews ?? 0) + (add.reviews ?? 0),
    new_cards: (row?.new_cards ?? 0) + (add.new_cards ?? 0),
    lessons_completed: (row?.lessons_completed ?? 0) + (add.lessons_completed ?? 0),
    seconds: (row?.seconds ?? 0) + (add.seconds ?? 0),
    updated_at: iso,
  });
}
