/// <reference lib="webworker" />
// Compiles C++ to WebAssembly with the in-browser clang toolchain.
// This worker is long-lived: the ~100 MB toolchain loads once and stays warm.
// It never runs user programs, so an infinite loop can't take it down.
import { commands, Exit } from '@yowasp/clang';
import toolchain from './toolchain.json';

export type CompilerRequest = { type: 'warmup'; id: number } | { type: 'compile'; id: number; source: string };

export type CompilerResponse =
  | { type: 'progress'; id: number; doneBytes: number; totalBytes: number }
  | { type: 'ready'; id: number; loadMs: number }
  | { type: 'compiled'; id: number; wasm: Uint8Array; diagnostics: string; loadMs: number; compileMs: number }
  | { type: 'compile_error'; id: number; diagnostics: string; loadMs: number; compileMs: number }
  | { type: 'failure'; id: number; message: string };

const clangxx = commands['clang++'];
const post = (msg: CompilerResponse, transfer: Transferable[] = []) => self.postMessage(msg, { transfer });

let loading: Promise<number> | null = null;
let pch: { header: string; pch: Uint8Array } | null = null;

/** Downloads a file, reporting bytes as they arrive. `total` is 0 when the server doesn't say. */
async function download(url: string, onBytes: (done: number, total: number) => void): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: HTTP ${res.status} (run npm run build:pch)`);
  const total = Number(res.headers.get('content-length') ?? 0);
  const chunks: Uint8Array[] = [];
  let done = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    chunks.push(value);
    done += value.length;
    onBytes(done, Math.max(total, done));
  }
  const out = new Uint8Array(done);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** Loads the toolchain and the precompiled STL header once. Resolves to the load time in ms. */
function ensureLoaded(id: number): Promise<number> {
  loading ??= (async () => {
    const t0 = performance.now();
    const base = import.meta.env.BASE_URL;
    // Progress covers both downloads: the compiler (reported by @yowasp/clang) and the precompiled header.
    const parts = { clang: [0, 0], pch: [0, 0] };
    const report = () =>
      post({
        type: 'progress',
        id,
        doneBytes: parts.clang[0] + parts.pch[0],
        totalBytes: parts.clang[1] + parts.pch[1],
      });
    // The header files keep their names across builds, so ask for them by the build's stamp: the service worker
    // (public/sw.js) caches by URL, and a new stamp means a new URL.
    const stamp = await fetch(`${base}toolchain/stamp.json`, { cache: 'no-cache' }).then((r) =>
      r.ok
        ? (r.json() as Promise<{ key: string }>)
        : Promise.reject(new Error('stamp.json missing: run npm run build:pch')),
    );
    const v = `?v=${stamp.key.slice(0, 16)}`;
    const [, header, pchBytes] = await Promise.all([
      // No args = just download and initialise the toolchain.
      clangxx(
        undefined,
        {},
        {
          fetchProgress: ({ doneLength, totalLength }) => {
            parts.clang = [doneLength, totalLength];
            report();
          },
        },
      ),
      fetch(`${base}toolchain/stl.h${v}`).then((r) =>
        r.ok ? r.text() : Promise.reject(new Error('stl.h missing: run npm run build:pch')),
      ),
      download(`${base}toolchain/stl.h.pch${v}`, (done, total) => {
        parts.pch = [done, total];
        report();
      }),
    ]);
    const loaded = { header, pch: pchBytes };
    pch = loaded;
    // The first compile is ~2x slower while the browser optimises the compiler's
    // code. Pay that cost here, during loading, instead of on the user's first run.
    await Promise.resolve(
      clangxx(
        [...toolchain.compileFlags, '-include-pch', 'stl.h.pch', '-include', 'stl.h', 'warm.cpp', '-o', 'warm.wasm'],
        {
          'stl.h': loaded.header,
          'stl.h.pch': loaded.pch,
          'warm.cpp': 'int main() { std::vector<int> v{1}; std::cout << v[0]; }',
        },
        { stdout: null, stderr: null },
      ),
    ).catch(() => {});
    return performance.now() - t0;
  })();
  // A failed load should be retryable on the next request.
  loading.catch(() => (loading = null));
  return loading;
}

async function compile(id: number, source: string) {
  const firstLoad = loading === null;
  const loadMs = await ensureLoaded(id);
  const t0 = performance.now();
  let diagnostics = '';
  const decoder = new TextDecoder();
  const stderr = (bytes: Uint8Array | null) => {
    if (bytes) diagnostics += decoder.decode(bytes, { stream: true });
  };
  try {
    const out = await clangxx(
      [...toolchain.compileFlags, '-include-pch', 'stl.h.pch', '-include', 'stl.h', 'main.cpp', '-o', 'main.wasm'],
      { 'stl.h': pch!.header, 'stl.h.pch': pch!.pch, 'main.cpp': source },
      { stdout: stderr, stderr },
    );
    const wasm = out?.['main.wasm'];
    if (!(wasm instanceof Uint8Array)) throw new Error('compiler produced no output');
    post(
      { type: 'compiled', id, wasm, diagnostics, loadMs: firstLoad ? loadMs : 0, compileMs: performance.now() - t0 },
      [wasm.buffer],
    );
  } catch (e) {
    if (e instanceof Exit) {
      post({
        type: 'compile_error',
        id,
        diagnostics,
        loadMs: firstLoad ? loadMs : 0,
        compileMs: performance.now() - t0,
      });
    } else {
      throw e;
    }
  }
}

self.onmessage = async (event: MessageEvent<CompilerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'warmup') {
      post({ type: 'ready', id: req.id, loadMs: await ensureLoaded(req.id) });
    } else {
      await compile(req.id, req.source);
    }
  } catch (e) {
    post({ type: 'failure', id: req.id, message: e instanceof Error ? e.message : String(e) });
  }
};
