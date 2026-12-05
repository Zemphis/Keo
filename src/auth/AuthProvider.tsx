import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { AuthContext, browserTimeZone, type AuthState, type Profile } from './auth';

async function loadProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle();
  if (error) {
    console.warn('Could not load profile', error.message);
    return null;
  }
  const profile = data as Profile | null;
  // First sign-in: the trigger can't know the browser's zone, so fill it in once.
  const tz = browserTimeZone();
  if (profile && !profile.timezone && tz) {
    const updated_at = new Date().toISOString();
    const { error: tzError } = await supabase
      .from('profiles')
      .update({ timezone: tz, updated_at })
      .eq('user_id', userId);
    if (!tzError) return { ...profile, timezone: tz, updated_at };
  }
  return profile;
}

/**
 * Tracks the Supabase session. Without a configured project everyone is a guest.
 * Sign-in redirects (`?code=` on /auth/callback) are exchanged by the client itself on load.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(supabaseConfigured ? { status: 'loading' } : { status: 'guest' });

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    let currentUserId: string | null = null;

    const apply = (session: Session | null) => {
      if (cancelled) return;
      if (!session) {
        currentUserId = null;
        setState({ status: 'guest' });
        return;
      }
      const user = session.user;
      const isNewUser = user.id !== currentUserId;
      currentUserId = user.id;
      // Keep any profile we already have for this user (token refreshes fire this too).
      setState((prev) =>
        prev.status === 'signed_in' && prev.user.id === user.id
          ? { ...prev, user }
          : { status: 'signed_in', user, profile: null },
      );
      if (isNewUser) {
        void loadProfile(user.id).then((profile) => {
          if (cancelled || currentUserId !== user.id) return;
          setState((prev) => (prev.status === 'signed_in' && prev.user.id === user.id ? { ...prev, profile } : prev));
        });
      }
    };

    // Supabase warns against awaiting its own calls inside this callback, so defer the work.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => apply(session), 0);
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  const updateProfile = useCallback<AuthContextValueUpdate>(
    async (changes) => {
      if (!supabase || state.status !== 'signed_in') throw new Error('Not signed in');
      const updated_at = new Date().toISOString();
      const { data, error } = await supabase
        .from('profiles')
        .update({ ...changes, updated_at })
        .eq('user_id', state.user.id)
        .select()
        .single();
      if (error) throw error;
      setState((prev) =>
        prev.status === 'signed_in' && prev.user.id === state.user.id ? { ...prev, profile: data as Profile } : prev,
      );
    },
    [state],
  );

  const userId = state.status === 'signed_in' ? state.user.id : null;
  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const profile = await loadProfile(userId);
    if (!profile) return;
    setState((prev) =>
      prev.status === 'signed_in' && prev.user.id === userId && prev.profile?.updated_at !== profile.updated_at
        ? { ...prev, profile }
        : prev,
    );
  }, [userId]);

  const value = useMemo(
    () => ({ state, configured: supabaseConfigured, updateProfile, refreshProfile }),
    [state, updateProfile, refreshProfile],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

type AuthContextValueUpdate = (
  changes: Partial<Pick<Profile, 'display_name' | 'timezone' | 'daily_goal' | 'settings'>>,
) => Promise<void>;
