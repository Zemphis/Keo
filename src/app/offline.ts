// The page's side of offline support (the service worker is public/sw.js): registering the worker, telling the
// learner when an update is ready, and Settings → Offline (what's stored on this device, downloading the runtimes).
import { useSyncExternalStore } from 'react';
import type { Language } from '../content/language';
import { isDesktop } from '../desktop/platform';

/**
 * The service worker only runs in production builds: the dev server serves files under unversioned URLs. The desktop
 * app doesn't need it: the app, lessons and runtimes are inside the installed program.
 */
export const offlineSupported =
  import.meta.env.PROD && !isDesktop && typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

/** The cache public/sw.js keeps the runtimes in. */
const TOOLCHAIN_CACHE = 'keo-toolchain-v1';

let updateReady = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function registerServiceWorker() {
  if (!offlineSupported) return;
  // A page that already had a worker when it loaded is running the old version once a new one takes over.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !updateReady) {
      updateReady = true;
      emit();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((e) => {
      console.warn('service worker registration failed', e);
    });
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** True once a new version of Keo has been stored and the page should reload to use it. */
export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => updateReady,
    () => false,
  );
}

export interface RuntimeFile {
  url: string;
  bytes: number;
}

export interface OfflineStatus {
  /** The app and every lesson are stored on this device. */
  appStored: boolean;
  runtimes: Record<Language, { bytes: number; storedBytes: number; files: RuntimeFile[] }>;
}

const base = () => new URL(import.meta.env.BASE_URL, location.href);

/** What's stored on this device, or null when offline support isn't running (dev, or the worker isn't in yet). */
export async function offlineStatus(): Promise<OfflineStatus | null> {
  if (!offlineSupported || !navigator.serviceWorker.controller) return null;
  const res = await fetch(new URL('offline.json', base()));
  if (!res.ok) return null;
  const info = (await res.json()) as { version: string; runtimes: Record<Language, RuntimeFile[]> };
  const appStored = await caches.has(`keo-app-${info.version}`).then(async (has) => {
    if (!has) return false;
    return !!(await (await caches.open(`keo-app-${info.version}`)).match('__keo/meta'));
  });
  const toolchain = await caches.open(TOOLCHAIN_CACHE);
  const runtimes = {} as OfflineStatus['runtimes'];
  for (const lang of ['cpp', 'python'] as const) {
    const files = info.runtimes[lang];
    let storedBytes = 0;
    for (const f of files) if (await toolchain.match(new URL(f.url, base()).href)) storedBytes += f.bytes;
    runtimes[lang] = { bytes: files.reduce((s, f) => s + f.bytes, 0), storedBytes, files };
  }
  return { appStored, runtimes };
}

/**
 * Downloads a runtime's files so they're stored for offline use (the service worker stores whatever passes through
 * it). Calls `onProgress` with the bytes received so far.
 */
export async function downloadRuntime(files: RuntimeFile[], onProgress: (received: number) => void): Promise<void> {
  const toolchain = await caches.open(TOOLCHAIN_CACHE);
  let done = 0;
  for (const f of files) {
    const url = new URL(f.url, base()).href;
    if (await toolchain.match(url)) {
      done += f.bytes;
      onProgress(done);
      continue;
    }
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`${f.url}: HTTP ${res.status}`);
    const reader = res.body.getReader();
    let received = 0;
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      received += value.byteLength;
      // Capped at the file's size, in case the server compressed it differently from the built file.
      onProgress(done + Math.min(received, f.bytes));
    }
    done += f.bytes;
    onProgress(done);
    // The worker stores the copy after answering; wait for it so the status that follows is right.
    for (let i = 0; i < 50 && !(await toolchain.match(url)); i++) await new Promise((r) => setTimeout(r, 100));
  }
}
