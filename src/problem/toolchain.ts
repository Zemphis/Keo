// Loading each language's runtime once per session, with progress that any number of components can watch: the
// C++ toolchain (~39 MB compressed) and Pyodide for Python (~13 MB), both cached after the first time. Nothing
// downloads until a coding step in that language is first opened.
import { useSyncExternalStore } from 'react';
import { offlineSupported } from '../app/offline';
import type { Language } from '../content/language';
import { sharedCppRunner } from '../runner/cpp/cppRunner';
import { sharedPythonRunner } from '../runner/python/pythonRunner';
import type { RunRequest, RunResult, ToolchainProgress } from '../runner/types';

export type ToolchainState =
  | { status: 'idle' }
  | { status: 'loading'; progress: ToolchainProgress | null; startedAt: number }
  | { status: 'ready'; loadMs: number }
  | { status: 'error'; message: string };

export interface LanguageRunner {
  warmup(onProgress?: (p: ToolchainProgress) => void): Promise<number>;
  run(req: RunRequest, onProgress?: (p: ToolchainProgress) => void): Promise<RunResult>;
}

/** The session's runner for a language (kept warm once loaded). */
export function runnerFor(language: Language): LanguageRunner {
  return language === 'python' ? sharedPythonRunner() : sharedCppRunner();
}

/** What the runtime is called in messages: "the C++ compiler", "the Python runtime". */
export const RUNTIME_NAME: Record<Language, string> = { cpp: 'C++ compiler', python: 'Python runtime' };

const states: Record<Language, ToolchainState> = { cpp: { status: 'idle' }, python: { status: 'idle' } };
const listeners = new Set<() => void>();

function set(language: Language, next: ToolchainState) {
  states[language] = next;
  for (const l of listeners) l();
}

/** How long a first visit waits for the service worker to take over, so the download gets cached. */
const SW_WAIT_MS = 3000;

/**
 * On a first visit the service worker (public/sw.js, registered on page load) may not control the page yet; a
 * download started before it does isn't cached. Wait for it briefly. Later visits are controlled from the start.
 */
async function serviceWorkerInControl(): Promise<void> {
  if (!offlineSupported || navigator.serviceWorker.controller) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, SW_WAIT_MS);
    navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
  });
}

/** Starts loading a language's runtime if it isn't loaded or loading already. */
export function loadToolchain(language: Language = 'cpp'): void {
  const s = states[language];
  if (s.status === 'loading' || s.status === 'ready') return;
  const startedAt = performance.now();
  set(language, { status: 'loading', progress: null, startedAt });
  serviceWorkerInControl()
    .then(() =>
      runnerFor(language).warmup((progress) => {
        const now = states[language];
        if (now.status === 'loading') set(language, { ...now, progress });
      }),
    )
    .then(
      (loadMs) => set(language, { status: 'ready', loadMs }),
      (e: unknown) =>
        set(language, {
          status: 'error',
          message:
            typeof navigator !== 'undefined' && navigator.onLine === false
              ? `You're offline and the ${RUNTIME_NAME[language]} isn't stored on this device yet. Connect once to download it, or store it ahead of time in Settings → Offline.`
              : e instanceof Error
                ? e.message
                : String(e),
        }),
    );
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** A language's runtime loading state, live. */
export function useToolchain(language: Language = 'cpp'): ToolchainState {
  const snapshot = () => states[language];
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** "12.3 MB" */
export function formatMb(bytes: number): string {
  return `${(bytes / 1e6).toFixed(bytes >= 1e7 ? 0 : 1)} MB`;
}
