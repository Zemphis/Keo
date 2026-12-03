import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True when .env.local has the Supabase URL and public anon key. */
export const supabaseConfigured = Boolean(url && anonKey);

/**
 * The app's single Supabase client, or null until the project is configured.
 * Only the public anon key belongs in the frontend; row-level security
 * policies are what keep each user's data private.
 */
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anonKey!) : null;
