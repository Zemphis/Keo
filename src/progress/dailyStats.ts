import type { KeoDb } from '../db/localDb';
import type { DailyStatsRow, Owner } from '../db/types';
import { queueDailyDelta } from '../sync/outbox';
import { goalFor } from './goal';

export type DailyCounters = Pick<DailyStatsRow, 'xp' | 'reviews' | 'new_cards' | 'lessons_completed' | 'seconds'>;

export interface DailyChange {
  /** The day's row before the change (undefined if there was none). */
  before: DailyStatsRow | undefined;
  /** The outbox increment, for a signed-in owner. */
  deltaId: string | null;
}

/**
 * Adds to a day's counters (creating the row if needed) and marks the day as met once its XP reaches the owner's
 * daily goal; for a signed-in owner the increment is queued for sync. Call inside a transaction over
 * progressScope(db).
 */
export async function addToDailyStats(
  db: KeoDb,
  owner: Owner,
  day: string,
  add: Partial<DailyCounters>,
  iso: string,
): Promise<DailyChange> {
  const row = await db.daily_stats.get([owner, day]);
  const xp = (row?.xp ?? 0) + (add.xp ?? 0);
  const goal = goalFor(owner);
  const goalMet = !!row?.goal_met || xp >= goal;
  await db.daily_stats.put({
    owner,
    day,
    xp,
    reviews: (row?.reviews ?? 0) + (add.reviews ?? 0),
    new_cards: (row?.new_cards ?? 0) + (add.new_cards ?? 0),
    lessons_completed: (row?.lessons_completed ?? 0) + (add.lessons_completed ?? 0),
    seconds: (row?.seconds ?? 0) + (add.seconds ?? 0),
    goal_met: goalMet,
    updated_at: iso,
  });
  const deltaId = await queueDailyDelta(db, owner, day, add, goal, goalMet);
  return { before: row && stripOwner(row), deltaId };
}

const stripOwner = ({ owner: _owner, ...row }: DailyStatsRow & { owner?: string }): DailyStatsRow => row;
