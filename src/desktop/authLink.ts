// Sign-in in the desktop app: Google (and the email link) can't come back to a page inside the app, so Supabase
// redirects the system browser to keo://auth/callback?code=…, Windows hands that to Keo (the deep-link plugin, or a
// second launch that src-tauri forwards to the running window), and the page swaps the code for a session. PKCE as
// in the browser: the code is useless without the verifier this app stored when it started the sign-in.

/** Registered in Supabase's redirect allow-list (docs/supabase-setup.md). */
export const DESKTOP_CALLBACK_URL = 'keo://auth/callback';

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
