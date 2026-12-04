import { useAuth } from '../auth/auth';
import { useTodayXp } from '../progress/hooks';
import { useDueSummary } from '../srs/hooks';

/** Daily XP goal for guests and new profiles (matches profiles.daily_goal's default). */
export const DEFAULT_DAILY_GOAL = 20;

export type SyncState = 'synced' | 'syncing' | 'offline';

export interface AppStatus {
  /** Days in a row with the daily goal met. */
  streak: number;
  dueToday: number;
  goal: { done: number; target: number; unit: 'XP' };
  sync: SyncState;
}

/** Status for the shell. Today's XP and due cards are real; the streak and sync state are still mocks until
 * Phase 7. */
export function useStatus(): AppStatus {
  const { state } = useAuth();
  const done = useTodayXp();
  const { dueToday } = useDueSummary();
  const target = (state.status === 'signed_in' ? state.profile?.daily_goal : null) ?? DEFAULT_DAILY_GOAL;
  return {
    streak: 4,
    dueToday,
    goal: { done, target, unit: 'XP' },
    sync: 'synced',
  };
}
