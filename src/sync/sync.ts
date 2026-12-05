import { createContext, use } from 'react';

/**
 *  - disabled: a guest (or no Supabase project): nothing to sync.
 *  - idle: up to date as of the last sync (changes made since are counted in `pending`).
 *  - syncing / offline / error: as named; offline and error keep changes on the device and retry.
 */
export type SyncStatus = 'disabled' | 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncInfo {
  status: SyncStatus;
  /** Changes on this device not pushed yet. */
  pending: number;
  lastSyncedAt: Date | null;
  error: string | null;
  /** Syncs now; resolves true when everything was pushed and pulled. */
  syncNow: () => Promise<boolean>;
}

export const DISABLED: SyncInfo = {
  status: 'disabled',
  pending: 0,
  lastSyncedAt: null,
  error: null,
  syncNow: async () => false,
};

export const SyncContext = createContext<SyncInfo>(DISABLED);

export function useSync(): SyncInfo {
  return use(SyncContext);
}
