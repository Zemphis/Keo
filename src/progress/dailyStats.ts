import type { KeoDb } from '../db/localDb';
import type { DailyStatsRow, Owner } from '../db/types';
import { goalFor } from './goal';

export type DailyCounters = Pick<DailyStatsRow, 'xp' | 'reviews' | 'new_cards' | 'lessons_completed' | 'seconds'>;

/**
 * Adds to a day's counters (creating the row if needed) and marks the day as met once its XP reaches the owner's
 * daily goal. Call inside a transaction that includes daily_stats. Returns the row as it was before.
 */
export async function addToDailyStats(
  db: KeoDb,
  owner: Owner,
  day: string,
  add: Partial<DailyCounters>,
  iso: string,
): Promise<DailyStatsRow | undefined> {
  const row = await db.daily_stats.get([owner, day]);
  const xp = (row?.xp ?? 0) + (add.xp ?? 0);
  await db.daily_stats.put({
    owner,
    day,
    xp,
    reviews: (row?.reviews ?? 0) + (add.reviews ?? 0),
    new_cards: (row?.new_cards ?? 0) + (add.new_cards ?? 0),
    lessons_completed: (row?.lessons_completed ?? 0) + (add.lessons_completed ?? 0),
    seconds: (row?.seconds ?? 0) + (add.seconds ?? 0),
    goal_met: !!row?.goal_met || xp >= goalFor(owner),
    updated_at: iso,
  });
  return row;
}
