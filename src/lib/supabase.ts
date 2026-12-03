import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Values still copied straight from .env.example count as missing. */
const isPlaceholder = (v: string | undefined) => !v || v.includes('your-project-ref') || v === 'your-anon-key';

/** True when .env.local has a real Supabase URL and public anon key. */
export const supabaseConfigured = !isPlaceholder(url) && !isPlaceholder(anonKey);

/**
 * The app's single Supabase client, or null until the project is configured.
 * Only the public anon key belongs in the frontend; row-level security
 * policies are what keep each user's data private.
 *
 * PKCE flow: OAuth and magic-link redirects come back with a one-time `?code=`
 * that the client swaps for a session on load (`detectSessionInUrl`), so tokens
 * never appear in the URL.
 */
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
