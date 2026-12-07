import { useCallback, useSyncExternalStore } from 'react';
import { useAuth } from '../auth/auth';
import { DEFAULT_LANGUAGE, isLanguage, type Language } from './language';

// The learner's programming language: which version of each lesson they see, and the language a problem opens in.
// Saved in profiles.settings.language for an account (every device agrees) and in localStorage for a guest.

const STORAGE_KEY = 'keo.language';
const listeners = new Set<() => void>();

function readGuest(): string | null {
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

export function saveGuestLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Not saved; it still applies until the page is reloaded.
  }
  for (const l of listeners) l();
}

export const parseLanguage = (raw: unknown): Language => (isLanguage(raw) ? raw : DEFAULT_LANGUAGE);

/** The learner's language and a setter (which throws if saving to the account fails). */
export function useLanguage(): [Language, (next: Language) => Promise<void>] {
  const { state, updateProfile } = useAuth();
  const guest = useSyncExternalStore(subscribe, readGuest, () => null);
  const profile = state.status === 'signed_in' ? state.profile : null;
  const signedIn = state.status === 'signed_in';
  const language = parseLanguage(signedIn ? profile?.settings?.language : guest);

  const save = useCallback(
    async (next: Language) => {
      if (!signedIn) return saveGuestLanguage(next);
      // Kept on the device too, so a later sign-out leaves the guest in the same language.
      saveGuestLanguage(next);
      await updateProfile({ settings: { ...(profile?.settings ?? {}), language: next } });
    },
    [signedIn, profile, updateProfile],
  );

  return [language, save];
}
