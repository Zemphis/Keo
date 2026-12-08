// The desktop app's half of sign-in (see authLink.ts): opening Google in the system browser, and finishing the sign-in
// when keo://auth/callback comes back. Loaded only in the desktop app.
import { getCurrent, onOpenUrl } from '@tauri-apps/plugin-deep-link';
import { openUrl } from '@tauri-apps/plugin-opener';
import { getSupabase } from '../lib/supabase';
import { parseAuthDeepLink } from './authLink';

export { openUrl as openInBrowser };

export type SignInResult = { ok: true } | { ok: false; message: string };

const handled = new Set<string>();

/** Swaps a callback's code for a session (once per code, however often the link is delivered). */
async function finish(raw: string): Promise<SignInResult | null> {
  const link = parseAuthDeepLink(raw);
  if (!link) return null;
  if (link.type === 'error') return { ok: false, message: link.message };
  if (handled.has(link.code)) return null;
  handled.add(link.code);
  const supabase = await getSupabase();
  if (!supabase) return { ok: false, message: 'Accounts are not set up on this build.' };
  const { error } = await supabase.auth.exchangeCodeForSession(link.code);
  if (!error) return { ok: true };
  // PKCE: the code only works in the copy of Keo that started the sign-in.
  if (/code verifier/i.test(error.message))
    return {
      ok: false,
      message: 'This sign-in was started somewhere else, or has already been used. Start it again here.',
    };
  return { ok: false, message: error.message };
}

/**
 * Calls `onResult` for every sign-in link: the one Keo was started with (it was closed when the browser came back)
 * and any that arrive while it runs. Returns a function that stops listening.
 */
export function listenForSignIn(onResult: (r: SignInResult) => void): () => void {
  let stopped = false;
  const handle = (urls: string[] | null) => {
    for (const url of urls ?? [])
      void finish(url).then(
        (r) => r && !stopped && onResult(r),
        (e: unknown) => !stopped && onResult({ ok: false, message: e instanceof Error ? e.message : String(e) }),
      );
  };
  void getCurrent().then(handle, () => {});
  const unlisten = onOpenUrl(handle);
  return () => {
    stopped = true;
    void unlisten.then((f) => f());
  };
}
