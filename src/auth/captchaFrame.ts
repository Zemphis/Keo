// Bot check for email sign-in (Cloudflare Turnstile, verified by Supabase Auth when it sends the code).
//
// Turnstile only runs on web domains listed for its site key, and the desktop app's page (http://tauri.localhost on
// Windows, tauri://localhost on macOS) can't be one, so the widget runs on Keo's public site (site/captcha/index.html
// on GitHub Pages) inside a frame and posts its one-time token back. Builds without VITE_TURNSTILE_SITE_KEY (development, the local stack, forks) skip the check;
// the Supabase project decides whether a token is required.

const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '';

/** The page that hosts the widget; VITE_CAPTCHA_PAGE overrides it (e.g. to test the page locally). */
export const CAPTCHA_PAGE =
  (import.meta.env.VITE_CAPTCHA_PAGE as string | undefined) || 'https://zemphis.github.io/Keo/captcha/';

export const captchaEnabled = siteKey !== '';

/** The frame's address for this page's origin and theme. */
export function captchaFrameUrl(pageOrigin: string, theme: 'dark' | 'light'): string {
  const url = new URL(CAPTCHA_PAGE);
  url.searchParams.set('sitekey', siteKey);
  url.searchParams.set('origin', pageOrigin);
  url.searchParams.set('theme', theme);
  return url.href;
}

export type CaptchaMessage =
  | { type: 'token'; token: string }
  | { type: 'expired' }
  | { type: 'error'; code: string }
  | { type: 'size'; height: number };

/** A message from the captcha frame, or null for anything else (other frames, other origins, malformed data). */
export function readCaptchaMessage(origin: string, data: unknown, framePage = CAPTCHA_PAGE): CaptchaMessage | null {
  if (origin !== new URL(framePage).origin) return null;
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.source !== 'keo-captcha') return null;
  switch (d.type) {
    case 'token':
      return typeof d.token === 'string' && d.token ? { type: 'token', token: d.token } : null;
    case 'expired':
      return { type: 'expired' };
    case 'error':
      return { type: 'error', code: String(d.code ?? '') };
    case 'size':
      return typeof d.height === 'number' && d.height >= 0 && d.height < 1000
        ? { type: 'size', height: d.height }
        : null;
    default:
      return null;
  }
}
