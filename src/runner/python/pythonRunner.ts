// Runs Python in the browser with Pyodide, behind the same interface as CppRunner. One warm worker runs one
// program at a time; a program that runs out of time gets its worker terminated, and a fresh one loads in the
// background so the next run doesn't wait for it.
import { supervise } from '../supervise';
import type { RunRequest, RunResult, ToolchainProgress } from '../types';
import type { PythonMessage, PythonRequest } from './python.worker';
import { DEFAULT_RECURSION_LIMIT } from './support';

const DEFAULT_TIMEOUT_MS = 10_000;
const OUTPUT_LIMIT_BYTES = 1 << 20; // 1 MiB of stdout + stderr

export class PythonRunner {
  private worker: Worker | null = null;
  private loading: Promise<number> | null = null;
  private ready = false;
  private progressListeners = new Set<(p: ToolchainProgress) => void>();
  /** Runs are queued: the worker runs one program at a time. */
  private queue: Promise<unknown> = Promise.resolve();

  get isWarm(): boolean {
    return this.ready;
  }

  private spawn(): Worker {
    const worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
    this.worker = worker;
    this.ready = false;
    this.loading = new Promise<number>((resolve, reject) => {
      const onMessage = (e: MessageEvent<PythonMessage>) => {
        const msg = e.data;
        if (msg.type === 'progress') {
          for (const l of this.progressListeners) l({ doneBytes: msg.doneBytes, totalBytes: msg.totalBytes });
        } else if (msg.type === 'ready') {
          worker.removeEventListener('message', onMessage);
          if (this.worker === worker) this.ready = true;
          resolve(msg.loadMs);
        } else if (msg.type === 'failure') {
          worker.removeEventListener('message', onMessage);
          this.discard(worker);
          reject(new Error(msg.message));
        }
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener(
        'error',
        (e) => {
          this.discard(worker);
          reject(new Error(`Python worker crashed: ${e.message}`));
        },
        { once: true },
      );
    });
    // Unhandled until someone awaits it; failures are reported to whoever does.
    this.loading.catch(() => {});
    worker.postMessage({ type: 'warmup' } satisfies PythonRequest);
    return worker;
  }

  private discard(worker: Worker) {
    worker.terminate();
    if (this.worker !== worker) return;
    this.worker = null;
    this.loading = null;
    this.ready = false;
  }

  /** Loads Pyodide ahead of the first run. Resolves with the load time (0 if it was already warm). */
  async warmup(onProgress?: (p: ToolchainProgress) => void): Promise<number> {
    if (this.ready) return 0;
    if (!this.worker) this.spawn();
    if (onProgress) this.progressListeners.add(onProgress);
    try {
      return await this.loading!;
    } finally {
      if (onProgress) this.progressListeners.delete(onProgress);
    }
  }

  run(req: RunRequest, onProgress?: (p: ToolchainProgress) => void): Promise<RunResult> {
    const next = this.queue.then(() => this.runNow(req, onProgress));
    this.queue = next.catch(() => {});
    return next;
  }

  private async runNow(req: RunRequest, onProgress?: (p: ToolchainProgress) => void): Promise<RunResult> {
    const loadMs = await this.warmup(onProgress);
    const worker = this.worker!;
    const outcome = supervise(worker, {
      timeoutMs: req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      step: req.step,
      stop: () => {
        this.discard(worker);
        // Have a fresh interpreter ready for the next run.
        void this.warmup().catch(() => {});
      },
    });
    worker.postMessage({
      type: 'run',
      source: req.source,
      stdin: req.stdin ?? '',
      outputLimitBytes: OUTPUT_LIMIT_BYTES,
      recursionLimit: DEFAULT_RECURSION_LIMIT,
      flushMarker: req.step?.marker,
    } satisfies PythonRequest);
    const exec = await outcome;
    return {
      status: exec.status,
      exitCode: exec.exitCode,
      stdout: exec.stdout,
      stderr: exec.stderr,
      diagnostics: exec.diagnostics,
      timings: { loadMs, compileMs: 0, runMs: exec.runMs },
    };
  }

  dispose() {
    if (this.worker) this.discard(this.worker);
  }
}

let shared: PythonRunner | null = null;

/** The app's Python runner, created on first use and kept for the session so the interpreter stays warm. */
export function sharedPythonRunner(): PythonRunner {
  shared ??= new PythonRunner();
  return shared;
}
