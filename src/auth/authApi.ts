import { getSupabase } from '../lib/supabase';

/** Where OAuth and magic links send the browser back to. Must be in Supabase's redirect allow-list. */
export const CALLBACK_PATH = '/auth/callback';
const NEXT_KEY = 'keo:auth-next';

async function requireClient() {
  const supabase = await getSupabase();
  if (!supabase) throw new Error('Accounts are not set up on this build (Supabase is not configured).');
  return supabase;
}

/** Only same-site paths are allowed as a post-sign-in destination, so `?next=` can't redirect off-site. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next.startsWith(CALLBACK_PATH) || next.startsWith('/signin')) return '/';
  return next;
}

/** Remembers where to go after the round trip through Google or the email link. */
export function rememberNext(next: string) {
  try {
    sessionStorage.setItem(NEXT_KEY, safeNext(next));
  } catch {
    /* storage blocked: we just land on Home */
  }
}

export function takeNext(): string {
  try {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return safeNext(next);
  } catch {
    return '/';
  }
}

function callbackUrl() {
  return `${window.location.origin}${CALLBACK_PATH}`;
}

/** Leaves the page for Google's consent screen; the browser comes back to /auth/callback. */
export async function signInWithGoogle(next: string) {
  rememberNext(next);
  const { error } = await (
    await requireClient()
  ).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callbackUrl() },
  });
  if (error) throw error;
}

/**
 * Emails a sign-in link that also carries a one-time code (6–10 digits, set per project; see
 * docs/supabase-setup.md for the template). The link only works in this browser (PKCE); the code
 * works anywhere.
 */
export async function sendMagicLink(email: string, next: string) {
  rememberNext(next);
  const { error } = await (
    await requireClient()
  ).auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string) {
  const { error } = await (await requireClient()).auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

export async function signOut() {
  // 'local' signs out this device only; other devices keep their sessions.
  const { error } = await (await requireClient()).auth.signOut({ scope: 'local' });
  if (error) throw error;
}
