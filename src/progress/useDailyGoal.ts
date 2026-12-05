import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../auth/auth';
import { localDb, progressScope } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import { GUEST } from '../db/types';
import { addToDailyStats } from './dailyStats';
import { localDay } from './day';
import { clampGoal, DEFAULT_DAILY_GOAL, goalFor, rememberGoal, subscribeGoals } from './goal';
import { useTimeZone } from './hooks';

/** The current owner's daily goal and a setter (which throws if saving to the account fails). */
export function useDailyGoal(): [number, (goal: number) => Promise<void>] {
  const { state, updateProfile } = useAuth();
  const owner = useDataOwner();
  const timeZone = useTimeZone();
  const profileGoal = state.status === 'signed_in' ? state.profile?.daily_goal : undefined;
  const local = useSyncExternalStore(
    subscribeGoals,
    () => goalFor(owner),
    () => DEFAULT_DAILY_GOAL,
  );

  // Keep the device's copy in step with the account.
  useEffect(() => {
    if (owner !== GUEST && profileGoal !== undefined) rememberGoal(owner, profileGoal);
  }, [owner, profileGoal]);

  const save = useCallback(
    async (goal: number) => {
      const clean = clampGoal(goal);
      if (owner !== GUEST) await updateProfile({ daily_goal: clean });
      rememberGoal(owner, clean);
      // A lower goal may already be met today: re-check today's row if there is one.
      const db = localDb();
      const now = new Date();
      const today = localDay(now, timeZone);
      await db.transaction('rw', progressScope(db), async () => {
        const row = await db.daily_stats.get([owner, today]);
        if (row && !row.goal_met && row.xp >= clean) await addToDailyStats(db, owner, today, {}, now.toISOString());
      });
    },
    [owner, timeZone, updateProfile],
  );

  return [profileGoal ?? local, save];
}
