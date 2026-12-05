import { useTodayXp } from '../progress/hooks';
import { useDailyGoal } from '../progress/useDailyGoal';
import { useStreak } from '../progress/useStreak';
import { useDueSummary } from '../srs/hooks';

export type SyncState = 'synced' | 'syncing' | 'offline';

export interface AppStatus {
  /** Days in a row with the daily goal met (freezes cover missed days). */
  streak: number;
  /** Streak freezes banked. */
  freezes: number;
  todayMet: boolean;
  dueToday: number;
  goal: { done: number; target: number; unit: 'XP' };
  sync: SyncState;
}

/** Status for the shell. The sync state is still a mock until the sync engine lands. */
export function useStatus(): AppStatus {
  const done = useTodayXp();
  const [target] = useDailyGoal();
  const { dueToday } = useDueSummary();
  const { current, freezes, todayMet } = useStreak();
  return {
    streak: current,
    freezes,
    todayMet,
    dueToday,
    goal: { done, target, unit: 'XP' },
    sync: 'synced',
  };
}
