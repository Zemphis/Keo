// Loading the C++ toolchain (~39 MB compressed, cached after the first time) once per session, with progress that
// any number of components can watch. Nothing downloads until a coding step is first opened.
import { useSyncExternalStore } from 'react';
import { sharedCppRunner } from '../runner/cpp/cppRunner';
import type { ToolchainProgress } from '../runner/types';

export type ToolchainState =
  | { status: 'idle' }
  | { status: 'loading'; progress: ToolchainProgress | null; startedAt: number }
  | { status: 'ready'; loadMs: number }
  | { status: 'error'; message: string };

let state: ToolchainState = { status: 'idle' };
const listeners = new Set<() => void>();

function set(next: ToolchainState) {
  state = next;
  for (const l of listeners) l();
}

/** How long a first visit waits for the service worker to take over, so the download gets cached. */
const SW_WAIT_MS = 3000;

/**
 * On a first visit the service worker (public/sw.js, registered on page load) may not control the page yet; a
 * download started before it does isn't cached. Wait for it briefly. Later visits are controlled from the start.
 */
async function serviceWorkerInControl(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || navigator.serviceWorker.controller) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, SW_WAIT_MS);
    navigator.serviceWorker.addEventListener('controllerchange', done, { once: true });
  });
}

/** Starts loading the toolchain if it isn't loaded or loading already. */
export function loadToolchain(): void {
  if (state.status === 'loading' || state.status === 'ready') return;
  const startedAt = performance.now();
  set({ status: 'loading', progress: null, startedAt });
  serviceWorkerInControl()
    .then(() =>
      sharedCppRunner().warmup((progress) => {
        if (state.status === 'loading') set({ ...state, progress });
      }),
    )
    .then(
      (loadMs) => set({ status: 'ready', loadMs }),
      (e: unknown) => set({ status: 'error', message: e instanceof Error ? e.message : String(e) }),
    );
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

/** The toolchain's loading state, live. */
export function useToolchain(): ToolchainState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** "12.3 MB" */
export function formatMb(bytes: number): string {
  return `${(bytes / 1e6).toFixed(bytes >= 1e7 ? 0 : 1)} MB`;
}
