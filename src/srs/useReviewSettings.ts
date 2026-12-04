import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../auth/auth';
import { parseReviewSettings, type ReviewSettings } from './settings';

// Where review settings live: in profiles.settings.review for an account (so every device agrees once Phase 7
// syncs the profile), and in localStorage for a guest.

const STORAGE_KEY = 'keo.review-settings';
const listeners = new Set<() => void>();

function readGuestRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // Storage blocked (private mode, sandboxed frame).
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Saves a guest's settings on this device. */
export function saveGuestReviewSettings(next: ReviewSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Not saved; the settings still apply until the page is reloaded.
  }
  for (const l of listeners) l();
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** The learner's review settings and a setter (which throws if saving to the account fails). */
export function useReviewSettings(): [ReviewSettings, (next: ReviewSettings) => Promise<void>] {
  const { state, updateProfile } = useAuth();
  const guestRaw = useSyncExternalStore(subscribe, readGuestRaw, () => null);
  const profile = state.status === 'signed_in' ? state.profile : null;
  const signedIn = state.status === 'signed_in';

  const settings = useMemo(
    () => parseReviewSettings(signedIn ? profile?.settings?.review : parseJson(guestRaw)),
    [signedIn, profile, guestRaw],
  );

  const save = useCallback(
    async (next: ReviewSettings) => {
      const clean = parseReviewSettings(next);
      if (!signedIn) return saveGuestReviewSettings(clean);
      await updateProfile({ settings: { ...(profile?.settings ?? {}), review: clean } });
    },
    [signedIn, profile, updateProfile],
  );

  return [settings, save];
}
