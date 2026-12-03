export type SyncState = 'synced' | 'syncing' | 'offline';

export interface AppStatus {
  /** Days in a row with the daily goal met. */
  streak: number;
  dueToday: number;
  goal: { done: number; target: number; unit: 'XP' };
  sync: SyncState;
}

/** Mock status for the shell. Phase 5 (reviews) and Phase 7 (streaks, sync) replace the internals. Nothing is due
 * until the review queue exists. */
export function useStatus(): AppStatus {
  return {
    streak: 4,
    dueToday: 0,
    goal: { done: 12, target: 20, unit: 'XP' },
    sync: 'synced',
  };
}
