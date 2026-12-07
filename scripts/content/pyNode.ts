// Run Python under Node with the same Pyodide build and `_keo` support module as the browser runner. Pyodide loads
// once (~5 s) in a long-lived worker thread; a program that runs past its time limit gets the worker terminated,
// and the next program starts a fresh one.
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { DEFAULT_RECURSION_LIMIT, INSTALL_PY_SUPPORT } from '../../src/runner/python/support.ts';

export interface PyExecResult {
  status: 'ok' | 'compile_error' | 'runtime_error' | 'timeout' | 'output_limit';
  stdout: string;
  stderr: string;
  /** Diagnostics for compile_error. */
  diagnostics: string;
  ms: number;
  /** Milliseconds each harness test took (BEGIN to RESULT marker), by test index. */
  testMs: number[];
}

const OUTPUT_LIMIT = 1 << 20;
const pyodideDir = new URL('../../node_modules/pyodide/', import.meta.url);
const pyodideUrl = new URL('pyodide.mjs', pyodideDir).href;
const indexURL = fileURLToPath(pyodideDir);

// Plain JS so the worker needs no TypeScript support.
const WORKER_SOURCE = `
const { parentPort, workerData } = require('node:worker_threads');
(async () => {
  const { loadPyodide } = await import(workerData.pyodideUrl);
  const py = await loadPyodide({ indexURL: workerData.indexURL });
  py.runPython(workerData.install);
  const run = py.pyimport('_keo').run;
  parentPort.postMessage({ type: 'ready' });
  parentPort.on('message', ({ source, stdin, limit }) => {
    const dec = { stdout: new TextDecoder(), stderr: new TextDecoder() };
    const out = { stdout: '', stderr: '' };
    let written = 0;
    let over = false;
    const begins = [];
    const testMs = [];
    const sink = (stream) => (buf) => {
      written += buf.length;
      if (written > ${OUTPUT_LIMIT}) { over = true; throw new Error('output limit'); }
      const text = dec[stream].decode(buf, { stream: true });
      if (stream === 'stdout') {
        const now = performance.now();
        for (const m of text.matchAll(/\\x1eKEO:(BEGIN|RESULT) (\\d+)/g)) {
          if (m[1] === 'BEGIN') begins[+m[2]] = now; else testMs[+m[2]] = now - begins[+m[2]];
        }
      }
      out[stream] += text;
      return buf.length;
    };
    py.setStdout({ write: sink('stdout') });
    py.setStderr({ write: sink('stderr') });
    const t0 = performance.now();
    const r = run(source, stdin, limit);
    const [status, text] = r.toJs();
    r.destroy();
    const ms = performance.now() - t0;
    parentPort.postMessage({
      status: over ? 'output_limit' : status,
      stdout: out.stdout,
      stderr: out.stderr + (status === 'runtime_error' ? text : ''),
      diagnostics: status === 'compile_error' ? text : '',
      ms,
      testMs,
    });
  });
})().catch((e) => parentPort.postMessage({ type: 'failure', message: String(e && e.stack || e) }));
`;

let worker: Promise<Worker> | null = null;

function startWorker(): Promise<Worker> {
  return new Promise((resolve, reject) => {
    const w = new Worker(WORKER_SOURCE, {
      eval: true,
      workerData: { pyodideUrl, indexURL, install: INSTALL_PY_SUPPORT },
    });
    w.once('message', (m: { type: string; message?: string }) => {
      if (m.type === 'ready') {
        w.unref();
        resolve(w);
      } else reject(new Error(`Pyodide failed to load: ${m.message}`));
    });
    w.once('error', reject);
  });
}

/** Runs a whole Python program (a harness or a predict-output drill) with a wall-clock limit. */
export async function runPython(source: string, stdin: string, timeoutMs: number): Promise<PyExecResult> {
  worker ??= startWorker();
  const w = await worker;
  // Keep the process alive while a program runs; an idle worker doesn't hold it open.
  w.ref();
  return new Promise<PyExecResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      w.off('message', onMessage);
      void w.terminate();
      worker = null;
      resolve({ status: 'timeout', stdout: '', stderr: '', diagnostics: '', ms: timeoutMs, testMs: [] });
    }, timeoutMs);
    const onMessage = (m: PyExecResult) => {
      clearTimeout(timer);
      resolve(m);
    };
    w.once('message', onMessage);
    w.once('error', (e) => {
      clearTimeout(timer);
      worker = null;
      reject(e);
    });
    w.postMessage({ source, stdin, limit: DEFAULT_RECURSION_LIMIT });
  }).finally(() => w.unref());
}

/** Lets the process exit (the worker is unref'd, but terminating it is tidier). */
export async function stopPython() {
  if (!worker) return;
  const w = await worker.catch(() => null);
  worker = null;
  await w?.terminate();
}
