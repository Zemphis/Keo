import { useTodayXp } from '../progress/hooks';
import { useDailyGoal } from '../progress/useDailyGoal';
import { useStreak } from '../progress/useStreak';
import { useDueSummary } from '../srs/hooks';
import { useSync } from '../sync/sync';

/** `pending`: changes made since the last sync, about to be pushed. */
export type SyncState = 'synced' | 'pending' | 'syncing' | 'offline' | 'error';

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

/** Status for the shell: streak, today's goal, due cards and sync. */
export function useStatus(): AppStatus {
  const done = useTodayXp();
  const [target] = useDailyGoal();
  const { dueToday } = useDueSummary();
  const { current, freezes, todayMet } = useStreak();
  const sync = useSync();
  return {
    streak: current,
    freezes,
    todayMet,
    dueToday,
    goal: { done, target, unit: 'XP' },
    sync:
      sync.status === 'syncing' || sync.status === 'offline' || sync.status === 'error'
        ? sync.status
        : sync.pending > 0
          ? 'pending'
          : 'synced',
  };
}
