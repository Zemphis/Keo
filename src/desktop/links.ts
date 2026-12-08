// In the desktop app a link to another site would otherwise open inside Keo's own window (or nowhere, for
// target="_blank"). Every off-site link goes to the system browser instead.
import { openUrl } from '@tauri-apps/plugin-opener';

/** The URL to hand to the system browser for a click on `target`, or null to let the page handle it. */
export function externalHref(target: EventTarget | null, pageOrigin: string): string | null {
  if (!(target instanceof Element)) return null;
  const a = target.closest('a[href]');
  if (!(a instanceof HTMLAnchorElement)) return null;
  let url: URL;
  try {
    url = new URL(a.getAttribute('href') ?? '', pageOrigin);
  } catch {
    return null;
  }
  if (url.protocol === 'mailto:') return url.href;
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  return url.origin === pageOrigin ? null : url.href;
}

export function openExternalLinksInBrowser() {
  const onClick = (e: MouseEvent) => {
    // Left and middle clicks (middle would otherwise open a second Keo window).
    if (e.defaultPrevented || e.button > 1) return;
    const href = externalHref(e.target, location.origin);
    if (!href) return;
    e.preventDefault();
    openUrl(href).catch((err: unknown) => console.warn('could not open', href, err));
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
}
