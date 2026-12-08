// Installing the web build as an app (home screen on a phone, app list on a computer). Chrome, Edge and Samsung Internet
// fire beforeinstallprompt, which Settings → Install turns into a button; Safari has no prompt, so Settings explains
// Share → Add to Home Screen instead. Installed copies ask for persistent storage so the browser doesn't clear the
// stored runtimes and a guest's progress when space runs low. Safari clears a site it isn't installed for after 7
// days unused; installed, it keeps it.
import { useSyncExternalStore } from 'react';
import { isDesktop } from '../desktop/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** installed: running as the installed app, or just installed from this tab. prompt: the browser can install it now.
 *  ios: iPhone/iPad, installed through the Share menu. manual: the browser's own menu, if it can at all. */
export type InstallState = 'installed' | 'prompt' | 'ios' | 'manual';

let deferred: BeforeInstallPromptEvent | null = null;
let installedHere = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone and iPad (iPadOS reports itself as a Mac, but with touch). Every browser there installs through Share. */
function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

async function persistStorage() {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* not supported: the browser keeps its usual rules */
  }
}

/** Call once at startup, before the browser fires beforeinstallprompt. */
export function setUpInstall() {
  if (isDesktop) return;
  window.addEventListener('beforeinstallprompt', (e) => {
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installedHere = true;
    emit();
    void persistStorage();
  });
  if (isStandalone()) void persistStorage();
}

function snapshot(): InstallState {
  if (installedHere || isStandalone()) return 'installed';
  if (deferred) return 'prompt';
  return isIOS() ? 'ios' : 'manual';
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    snapshot,
    () => 'manual',
  );
}

/** Shows the browser's install dialog (only while useInstallState() is 'prompt'). */
export async function promptInstall(): Promise<void> {
  const e = deferred;
  if (!e) return;
  deferred = null; // A prompt can only be shown once.
  emit();
  await e.prompt();
  await e.userChoice;
}
