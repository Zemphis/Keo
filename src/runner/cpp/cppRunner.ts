import type { RunRequest, RunResult, ToolchainProgress } from '../types';
import type { CompilerRequest, CompilerResponse } from './compiler.worker';
import type { ExecRequest, ExecResponse } from './exec.worker';

const DEFAULT_TIMEOUT_MS = 5000;
const OUTPUT_LIMIT_BYTES = 1 << 20; // 1 MiB of stdout + stderr

type Pending = {
  resolve: (msg: CompilerResponse) => void;
  reject: (err: Error) => void;
  onProgress?: (p: ToolchainProgress) => void;
};

/**
 * Compiles and runs C++ in the browser.
 * - A long-lived compiler worker keeps the toolchain warm.
 * - Each run gets a fresh exec worker, terminated if it exceeds the time limit.
 */
export class CppRunner {
  private compiler: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, Pending>();

  private getCompiler(): Worker {
    if (!this.compiler) {
      this.compiler = new Worker(new URL('./compiler.worker.ts', import.meta.url), { type: 'module' });
      this.compiler.onmessage = (e: MessageEvent<CompilerResponse>) => {
        const msg = e.data;
        const p = this.pending.get(msg.id);
        if (!p) return;
        if (msg.type === 'progress') {
          p.onProgress?.({ doneBytes: msg.doneBytes, totalBytes: msg.totalBytes });
          return;
        }
        this.pending.delete(msg.id);
        if (msg.type === 'failure') p.reject(new Error(msg.message));
        else p.resolve(msg);
      };
      this.compiler.onerror = (e) => {
        const err = new Error(`compiler worker crashed: ${e.message}`);
        for (const p of this.pending.values()) p.reject(err);
        this.pending.clear();
        this.compiler?.terminate();
        this.compiler = null;
      };
    }
    return this.compiler;
  }

  private request(
    body:
      | Omit<Extract<CompilerRequest, { type: 'warmup' }>, 'id'>
      | Omit<Extract<CompilerRequest, { type: 'compile' }>, 'id'>,
    onProgress?: (p: ToolchainProgress) => void,
  ): Promise<CompilerResponse> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, onProgress });
      this.getCompiler().postMessage({ ...body, id } as CompilerRequest);
    });
  }

  /** Downloads and initialises the toolchain ahead of the first compile. */
  async warmup(onProgress?: (p: ToolchainProgress) => void): Promise<number> {
    const msg = await this.request({ type: 'warmup' }, onProgress);
    return msg.type === 'ready' ? msg.loadMs : 0;
  }

  async run(req: RunRequest, onProgress?: (p: ToolchainProgress) => void): Promise<RunResult> {
    const compiled = await this.request({ type: 'compile', source: req.source }, onProgress);
    if (compiled.type === 'compile_error') {
      return {
        status: 'compile_error',
        exitCode: null,
        stdout: '',
        stderr: '',
        diagnostics: compiled.diagnostics,
        timings: { loadMs: compiled.loadMs, compileMs: compiled.compileMs, runMs: 0 },
      };
    }
    if (compiled.type !== 'compiled') throw new Error(`unexpected compiler reply: ${compiled.type}`);

    const exec = await execWithTimeout(
      { wasm: compiled.wasm, stdin: req.stdin ?? '', outputLimitBytes: OUTPUT_LIMIT_BYTES },
      req.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    return {
      status: exec.status,
      exitCode: exec.exitCode,
      stdout: exec.stdout,
      stderr: exec.stderr,
      diagnostics: compiled.diagnostics,
      timings: { loadMs: compiled.loadMs, compileMs: compiled.compileMs, runMs: exec.runMs },
    };
  }

  dispose() {
    this.compiler?.terminate();
    this.compiler = null;
  }
}

function execWithTimeout(
  req: ExecRequest,
  timeoutMs: number,
): Promise<Omit<ExecResponse, 'status'> & { status: ExecResponse['status'] | 'timeout' }> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./exec.worker.ts', import.meta.url), { type: 'module' });
    const started = performance.now();
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ status: 'timeout', exitCode: null, stdout: '', stderr: '', runMs: performance.now() - started });
    }, timeoutMs);
    worker.onmessage = (e: MessageEvent<ExecResponse>) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(e.data);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      worker.terminate();
      reject(new Error(`exec worker crashed: ${e.message}`));
    };
    worker.postMessage(req, [req.wasm.buffer]);
  });
}
