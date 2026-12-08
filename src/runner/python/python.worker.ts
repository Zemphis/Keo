/// <reference lib="webworker" />
// Runs Python with Pyodide. Unlike the C++ exec worker this one is long-lived: loading Pyodide takes a second or
// two even from cache, so it stays warm between runs. A program that runs too long can't be interrupted from
// inside, so the main thread terminates the worker and starts a new one (see PythonRunner).
//
// Pyodide's files are self-hosted under /pyodide/<version>/ (copied there by scripts/build-pyodide.mjs) and cached
// by the service worker like the C++ toolchain.
import { loadPyodide, version, type PyodideAPI } from 'pyodide';
import { createOutputBatcher } from '../outputBatcher';
import type { ExecMessage } from '../supervise';
import { INSTALL_PY_SUPPORT } from './support';

export type PythonRequest =
  | { type: 'warmup' }
  | {
      type: 'run';
      source: string;
      stdin: string;
      outputLimitBytes: number;
      recursionLimit: number;
      /** Text that must reach the page as soon as it is written (the harness's per-test marker). */
      flushMarker?: string;
    };

export type PythonMessage =
  | { type: 'progress'; doneBytes: number; totalBytes: number }
  | { type: 'ready'; loadMs: number }
  | { type: 'failure'; message: string }
  | ExecMessage;

const post = (msg: PythonMessage) => self.postMessage(msg);

const indexURL = new URL(`${import.meta.env.BASE_URL}pyodide/${version}/`, self.location.origin).href;
/** The big files, fetched first so loading can show progress (Pyodide then reads them from the cache). */
const PREFETCH = ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide.asm.mjs'];

async function prefetch() {
  const sizes = new Map<string, number>();
  const done = new Map<string, number>();
  const report = () => {
    const total = [...sizes.values()].reduce((a, b) => a + b, 0);
    post({ type: 'progress', doneBytes: [...done.values()].reduce((a, b) => a + b, 0), totalBytes: total });
  };
  await Promise.all(
    PREFETCH.map(async (name) => {
      const res = await fetch(indexURL + name);
      if (!res.ok || !res.body) throw new Error(`${name}: HTTP ${res.status}`);
      sizes.set(name, Number(res.headers.get('content-length')) || 0);
      done.set(name, 0);
      const reader = res.body.getReader();
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) break;
        done.set(name, (done.get(name) ?? 0) + value.length);
        // Without a Content-Length (compressed responses) the total grows with what has arrived.
        if (!sizes.get(name)) sizes.set(name, done.get(name)!);
        report();
      }
    }),
  );
}

let pyodide: Promise<{
  py: PyodideAPI;
  run: (src: string, stdin: string, limit: number) => { toJs(): unknown; destroy(): void };
}> | null = null;

function load() {
  pyodide ??= (async () => {
    const t0 = performance.now();
    await prefetch();
    const py = await loadPyodide({ indexURL, packages: [] });
    py.runPython(INSTALL_PY_SUPPORT);
    const run = py.pyimport('_keo').run;
    post({ type: 'ready', loadMs: performance.now() - t0 });
    return { py, run };
  })();
  return pyodide;
}

class OutputLimitExceeded extends Error {}

self.onmessage = async (event: MessageEvent<PythonRequest>) => {
  const req = event.data;
  let loaded;
  try {
    loaded = await load();
  } catch (e) {
    post({ type: 'failure', message: e instanceof Error ? e.message : String(e) });
    return;
  }
  if (req.type === 'warmup') return;

  const { py, run } = loaded;
  const decoder = { stdout: new TextDecoder(), stderr: new TextDecoder() };
  const out = createOutputBatcher((stream, text) => post({ type: 'output', stream, text }), {
    flushMarker: req.flushMarker,
  });
  let written = 0;
  let overLimit = false;
  const sink = (stream: 'stdout' | 'stderr') => ({
    write: (bytes: Uint8Array) => {
      written += bytes.length;
      if (written > req.outputLimitBytes) {
        overLimit = true;
        throw new OutputLimitExceeded();
      }
      out.write(stream, decoder[stream].decode(bytes, { stream: true }));
      return bytes.length;
    },
  });
  py.setStdout(sink('stdout'));
  py.setStderr(sink('stderr'));

  const t0 = performance.now();
  const result = run(req.source, req.stdin, req.recursionLimit);
  const [status, text] = result.toJs() as ['ok' | 'compile_error' | 'runtime_error', string];
  result.destroy();
  const runMs = performance.now() - t0;
  out.flush();
  post({
    type: 'exit',
    status: overLimit ? 'output_limit' : status,
    exitCode: status === 'ok' ? 0 : status === 'runtime_error' ? 1 : null,
    trap: status === 'runtime_error' && !overLimit ? `\n${text}` : '',
    runMs,
    diagnostics: status === 'compile_error' ? text : '',
  });
};
