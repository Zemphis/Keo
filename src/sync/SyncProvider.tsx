import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/auth';
import { useToast } from '../components/Toast/toast';
import { describeSummary, hasGuestData, supabaseRemote, uploadGuestProgress } from '../db/guestUpload';
import { localDb } from '../db/localDb';
import { loadedSupabase } from '../lib/supabase';
import { useLiveQuery } from '../progress/useLiveQuery';
import { syncOnce } from './engine';
import { pendingCount } from './outbox';
import { supabaseSync } from './supabaseRemote';
import { DISABLED, SyncContext, type SyncInfo, type SyncStatus } from './sync';

/** Wait after a local change before pushing, so a burst of reviews goes up together. */
const PUSH_DELAY_MS = 1500;
/** Focus syncs at most this often. */
const FOCUS_INTERVAL_MS = 15_000;
/** Retry delays after a failure (the last one repeats). */
const RETRY_MS = [5_000, 30_000, 120_000, 300_000];

// One guest-upload attempt per user per page load, even under StrictMode's double effects.
const guestUploadTried = new Set<string>();

/**
 * Keeps a signed-in user's progress in step with Supabase: on sign-in (after moving any guest progress into the
 * account), shortly after each local change, when the tab regains focus and when the connection comes back.
 * Failures keep the changes in the outbox and retry with back-off.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  const userId = state.status === 'signed_in' ? state.user.id : null;
  // Signed in means the client has loaded (see lib/supabase.ts).
  const supabase = userId ? loadedSupabase() : null;
  if (!userId || !supabase) return <SyncContext value={DISABLED}>{children}</SyncContext>;
  // Keyed by user, so switching accounts starts from a clean slate.
  return (
    <UserSync key={userId} userId={userId} client={supabase}>
      {children}
    </UserSync>
  );
}

function UserSync({ userId, client, children }: { userId: string; client: SupabaseClient; children: ReactNode }) {
  const { refreshProfile } = useAuth();
  const toast = useToast();
  const pending = useLiveQuery(() => pendingCount(localDb(), userId), [userId], 0);

  const [status, setStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const running = useRef<Promise<boolean> | null>(null);
  const again = useRef(false);
  const failures = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFocusSync = useRef(0);
  const runRef = useRef<() => Promise<boolean>>(async () => false);

  const run = useCallback(async (): Promise<boolean> => {
    if (running.current) {
      again.current = true;
      return running.current;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('offline');
      return false;
    }
    const db = localDb();

    const moveGuestProgress = async () => {
      try {
        if (!(await hasGuestData(db))) return;
        const summary = await uploadGuestProgress(db, supabaseRemote(client, userId), userId);
        toast({
          title: 'Guest progress saved to your account',
          description: `Moved ${describeSummary(summary)} from this device.`,
          tone: 'success',
        });
      } catch (e) {
        console.error('Guest progress upload failed', e);
        toast({
          title: "Couldn't save your guest progress yet",
          description: "It's still on this device and will be uploaded next time you open Keo.",
          tone: 'warning',
          duration: 8000,
        });
      }
    };

    const attempt = (async () => {
      setStatus('syncing');
      try {
        if (!guestUploadTried.has(userId)) {
          guestUploadTried.add(userId);
          await moveGuestProgress();
        }
        do {
          again.current = false;
          await syncOnce(db, supabaseSync(client, userId), userId);
        } while (again.current);
        failures.current = 0;
        setError(null);
        setLastSyncedAt(new Date());
        setStatus('idle');
        return true;
      } catch (e) {
        console.warn('Sync failed', e);
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        setStatus(offline ? 'offline' : 'error');
        setError(offline ? null : e instanceof Error ? e.message : String(e));
        const delay = RETRY_MS[Math.min(failures.current, RETRY_MS.length - 1)];
        failures.current++;
        if (retryTimer.current) clearTimeout(retryTimer.current);
        retryTimer.current = setTimeout(() => void runRef.current(), delay);
        return false;
      } finally {
        running.current = null;
      }
    })();
    running.current = attempt;
    return attempt;
  }, [userId, client, toast]);

  useEffect(() => {
    runRef.current = run;
  }, [run]);

  // Sign-in (and page load while signed in).
  // Deferred a tick, so StrictMode's mount-unmount-mount starts one sync, not two.
  useEffect(() => {
    const id = setTimeout(() => void run(), 0);
    return () => {
      clearTimeout(id);
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [run]);

  // Local changes: push shortly after.
  useEffect(() => {
    if (pending === 0) return;
    const id = setTimeout(() => void run(), PUSH_DELAY_MS);
    return () => clearTimeout(id);
  }, [pending, run]);

  // Focus, visibility and connectivity.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastFocusSync.current < FOCUS_INTERVAL_MS) return;
      lastFocusSync.current = Date.now();
      void refreshProfile().catch(() => undefined);
      void run();
    };
    const onOnline = () => {
      failures.current = 0;
      void run();
    };
    const onOffline = () => setStatus('offline');
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [run, refreshProfile]);

  const value = useMemo<SyncInfo>(
    () => ({ status, pending, lastSyncedAt, error, syncNow: run }),
    [status, pending, lastSyncedAt, error, run],
  );
  return <SyncContext value={value}>{children}</SyncContext>;
}
