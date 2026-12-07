// Watching a program run in a worker, for every language: collects the output it streams, enforces the overall
// and per-step time limits, and settles when the worker reports the program's exit. The worker can't be stopped
// from inside (the program runs synchronously), so a timeout calls `stop`, which terminates it.
import type { RunRequest, RunResult } from './types';

/** What a run worker posts while a program runs. */
export type ExecMessage =
  | { type: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | {
      type: 'exit';
      status: 'ok' | 'runtime_error' | 'output_limit' | 'compile_error';
      exitCode: number | null;
      /** Extra text for stderr, e.g. the WebAssembly trap message or a Python traceback. */
      trap: string;
      runMs: number;
      /** Compile errors (Python reports syntax errors when the program starts). */
      diagnostics?: string;
    };

export type ExecOutcome = Pick<RunResult, 'status' | 'exitCode' | 'stdout' | 'stderr'> & {
  runMs: number;
  diagnostics: string;
};

/**
 * Resolves when the program exits or is stopped. Output written before a timeout is kept. Only messages that look
 * like ExecMessage are handled, so the worker may post other kinds (e.g. loading progress) on the same port.
 */
export function supervise(
  worker: Worker,
  { timeoutMs, step, stop }: { timeoutMs: number; step?: RunRequest['step']; stop: () => void },
): Promise<ExecOutcome> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let stdout = '';
    let stderr = '';
    let settled = false;
    let stepTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      settled = true;
      clearTimeout(total);
      clearTimeout(stepTimer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
    };
    const timeout = () => {
      if (settled) return;
      finish();
      stop();
      resolve({
        status: 'timeout',
        exitCode: null,
        stdout,
        stderr,
        runMs: performance.now() - started,
        diagnostics: '',
      });
    };
    const total = setTimeout(timeout, timeoutMs);
    /** Markers before this index have been counted. */
    let scanned = 0;
    const armStep = (ms: number) => {
      clearTimeout(stepTimer);
      stepTimer = setTimeout(timeout, ms);
    };
    if (step) armStep(step.timeoutMs + (step.firstStepGraceMs ?? 0));

    const onMessage = (e: MessageEvent<ExecMessage>) => {
      if (settled) return;
      const msg = e.data;
      if (msg.type === 'output') {
        if (msg.stream === 'stdout') {
          // Look for a marker in the new text, plus enough of the old to catch one split across two chunks.
          const from = Math.max(scanned, stdout.length - (step?.marker.length ?? 0) + 1, 0);
          stdout += msg.text;
          if (step) {
            let found = false;
            for (let i = stdout.indexOf(step.marker, from); i >= 0; i = stdout.indexOf(step.marker, i + 1)) {
              found = true;
              scanned = i + 1;
            }
            if (found) armStep(step.timeoutMs);
          }
        } else stderr += msg.text;
        return;
      }
      if (msg.type !== 'exit') return;
      finish();
      resolve({
        status: msg.status,
        exitCode: msg.exitCode,
        stdout,
        stderr: stderr + msg.trap,
        runMs: msg.runMs,
        diagnostics: msg.diagnostics ?? '',
      });
    };
    const onError = (e: ErrorEvent) => {
      if (settled) return;
      finish();
      stop();
      reject(new Error(`run worker crashed: ${e.message}`));
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
  });
}
