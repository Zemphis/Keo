// Sign-in in the desktop app: Google (and the email link) can't come back to a page inside the app, so Supabase
// redirects the system browser to Keo's site (site/auth/callback/), which forwards the result to
// keo://auth/callback?code=… and tells the learner they can close the tab. The OS hands that link to Keo (the
// deep-link plugin, or a second launch that src-tauri forwards to the running window), and the page swaps the code
// for a session. PKCE as in the browser: the code is useless without the verifier this app stored when it started
// the sign-in.

/**
 * Where Supabase sends the browser after a desktop sign-in: a page on Keo's site that opens keo://auth/callback and
 * says the tab can be closed (sending the browser straight to keo:// left it on a blank page). Must be in Supabase's
 * redirect allow-list (docs/supabase-setup.md §8a).
 */
export const DESKTOP_CALLBACK_URL = 'https://zemphis.github.io/Keo/auth/callback/';

export type AuthDeepLink = { type: 'code'; code: string } | { type: 'error'; message: string };

/** What a keo:// URL carries for sign-in, or null when it isn't a sign-in callback. */
export function parseAuthDeepLink(raw: string): AuthDeepLink | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  // keo://auth/callback parses as host "auth", path "/callback".
  if (url.protocol !== 'keo:' || `${url.host}${url.pathname}`.replace(/\/+$/, '') !== 'auth/callback') return null;
  const query = url.searchParams;
  const hash = new URLSearchParams(url.hash.slice(1));
  const code = query.get('code');
  if (code) return { type: 'code', code };
  const error =
    query.get('error_description') ?? hash.get('error_description') ?? query.get('error') ?? hash.get('error');
  return { type: 'error', message: error ? error.replace(/\+/g, ' ') : 'The sign-in link was incomplete.' };
}
