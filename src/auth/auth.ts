import type { User } from '@supabase/supabase-js';
import { createContext, use } from 'react';

/** A row of public.profiles (see supabase/migrations). */
export interface Profile {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  timezone: string | null;
  daily_goal: number;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type AuthState =
  /** Restoring a saved session, or finishing a sign-in redirect. */
  | { status: 'loading' }
  /** No account: progress lives in IndexedDB on this device only. */
  | { status: 'guest' }
  | { status: 'signed_in'; user: User; profile: Profile | null };

export interface AuthContextValue {
  state: AuthState;
  /** False when this build has no Supabase project: everyone is a guest and sign-in is unavailable. */
  configured: boolean;
  updateProfile: (
    changes: Partial<Pick<Profile, 'display_name' | 'timezone' | 'daily_goal' | 'settings'>>,
  ) => Promise<void>;
  /** Reloads the profile (another device may have changed the goal or settings). */
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

/** The signed-in user's id, or null for guests (and while loading). */
export function useUserId(): string | null {
  const { state } = useAuth();
  return state.status === 'signed_in' ? state.user.id : null;
}

/** The browser's IANA time zone, e.g. "Australia/Adelaide". */
export function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/** Name to show for a signed-in user: profile name, then provider name, then the email's local part. */
export function displayName(user: User, profile: Profile | null): string {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fromMeta =
    typeof meta?.full_name === 'string' ? meta.full_name : typeof meta?.name === 'string' ? meta.name : '';
  return profile?.display_name || fromMeta || user.email?.split('@')[0] || 'You';
}
