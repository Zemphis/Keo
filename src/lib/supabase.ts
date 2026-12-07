import type { SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Values still copied straight from .env.example count as missing. */
const isPlaceholder = (v: string | undefined) => !v || v.includes('your-project-ref') || v === 'your-anon-key';

/** True when .env.local has a real Supabase URL and public anon key. */
export const supabaseConfigured = !isPlaceholder(url) && !isPlaceholder(anonKey);

// The Supabase client is ~200 kB of JavaScript that a guest never needs, so it loads on demand (ROADMAP step 41):
// at startup only when this browser has a stored session or is coming back from a sign-in, otherwise when the
// learner signs in.

let client: SupabaseClient | null = null;
let loading: Promise<SupabaseClient | null> | null = null;
const waiters = new Set<(c: SupabaseClient) => void>();

/**
 * The app's single Supabase client, loading it if needed; null when the project isn't configured.
 * Only the public anon key belongs in the frontend; row-level security policies are what keep each user's data
 * private.
 *
 * PKCE flow: OAuth and magic-link redirects come back with a one-time `?code=` that the client swaps for a session on
 * load (`detectSessionInUrl`), so tokens never appear in the URL.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return Promise.resolve(null);
  loading ??= import('@supabase/supabase-js').then(({ createClient }) => {
    client = createClient(url!, anonKey!, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    for (const w of waiters) w(client);
    waiters.clear();
    return client;
  });
  return loading;
}

/** The client if it has loaded. Signed-in code can rely on it: a session only exists once the client has loaded. */
export function loadedSupabase(): SupabaseClient | null {
  return client;
}

/** Calls `fn` once the client loads (at once if it has). Returns a function that cancels the wait. */
export function whenSupabaseLoads(fn: (c: SupabaseClient) => void): () => void {
  if (client) {
    fn(client);
    return () => {};
  }
  waiters.add(fn);
  return () => waiters.delete(fn);
}

/** Whether supabase-js keeps a session in this browser (its storage key is `sb-<project ref>-auth-token`). */
export function isSessionKey(key: string | null): boolean {
  return !!key && key.startsWith('sb-') && key.endsWith('-auth-token');
}

/** True when startup needs the client: a stored session to restore, or a sign-in redirect to complete. */
export function needsSupabaseAtStartup(): boolean {
  if (!supabaseConfigured) return false;
  if (new URLSearchParams(location.search).has('code') || location.hash.includes('access_token')) return true;
  try {
    for (let i = 0; i < localStorage.length; i++) if (isSessionKey(localStorage.key(i))) return true;
  } catch {
    return true; // Can't tell: load it.
  }
  return false;
}
