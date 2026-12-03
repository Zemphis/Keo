// Compile and run C++ under Node with the same toolchain, flags and precompiled header as the browser runner.
// Each program runs in a worker thread so a timeout can stop it without taking the checker down.
import { commands, Exit } from '@yowasp/clang';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';

const toolchain = JSON.parse(readFileSync(new URL('../../src/runner/cpp/toolchain.json', import.meta.url), 'utf8')) as {
  compileFlags: string[];
};

export const COMPILE_FLAGS = toolchain.compileFlags;

let pch: { header: string; pch: Uint8Array } | null = null;
function loadPch(root: string) {
  if (pch) return pch;
  const dir = join(root, 'public', 'toolchain');
  if (!existsSync(join(dir, 'stl.h.pch'))) throw new Error('public/toolchain/stl.h.pch missing: run npm run build:pch');
  pch = { header: readFileSync(join(dir, 'stl.h'), 'utf8'), pch: new Uint8Array(readFileSync(join(dir, 'stl.h.pch'))) };
  return pch;
}

export type CompileResult = { ok: true; wasm: Uint8Array; diagnostics: string } | { ok: false; diagnostics: string };

export async function compileCpp(root: string, source: string): Promise<CompileResult> {
  const { header, pch: pchBytes } = loadPch(root);
  let diagnostics = '';
  const decoder = new TextDecoder();
  const sink = (bytes: Uint8Array | null) => {
    if (bytes) diagnostics += decoder.decode(bytes, { stream: true });
  };
  try {
    const out = await commands['clang++'](
      [...COMPILE_FLAGS, '-include-pch', 'stl.h.pch', '-include', 'stl.h', 'main.cpp', '-o', 'main.wasm'],
      { 'stl.h': header, 'stl.h.pch': pchBytes, 'main.cpp': source },
      { stdout: sink, stderr: sink, fetchProgress: () => {} },
    );
    const wasm = out?.['main.wasm'];
    if (!(wasm instanceof Uint8Array)) return { ok: false, diagnostics: diagnostics || 'compiler produced no output' };
    return { ok: true, wasm, diagnostics };
  } catch (e) {
    if (e instanceof Exit) return { ok: false, diagnostics };
    throw e;
  }
}

export interface ExecResult {
  status: 'ok' | 'runtime_error' | 'timeout' | 'output_limit';
  exitCode: number | null;
  stdout: string;
  stderr: string;
  ms: number;
}

const OUTPUT_LIMIT = 1 << 20;

// Plain JS so the worker needs no TypeScript support.
const WORKER_SOURCE = `
const { workerData, parentPort } = require('node:worker_threads');
const { WASI } = require('node:wasi');
const fs = require('node:fs');
const { wasm, stdinPath, stdoutPath, stderrPath } = workerData;
const fds = [fs.openSync(stdinPath, 'r'), fs.openSync(stdoutPath, 'w'), fs.openSync(stderrPath, 'w')];
const wasi = new WASI({ version: 'preview1', args: ['main'], stdin: fds[0], stdout: fds[1], stderr: fds[2], returnOnExit: true });
let code;
try {
  const instance = new WebAssembly.Instance(new WebAssembly.Module(wasm), { wasi_snapshot_preview1: wasi.wasiImport });
  code = wasi.start(instance);
} catch (e) {
  fs.writeSync(fds[2], '\\n' + String(e && e.message || e) + '\\n');
  code = 134;
}
fds.forEach((fd) => fs.closeSync(fd));
parentPort.postMessage(code);
`;

export async function execWasm(wasm: Uint8Array, stdin: string, timeoutMs: number): Promise<ExecResult> {
  const dir = mkdtempSync(join(tmpdir(), 'keo-run-'));
  const stdinPath = join(dir, 'in');
  const stdoutPath = join(dir, 'out');
  const stderrPath = join(dir, 'err');
  writeFileSync(stdinPath, stdin);
  const t0 = performance.now();
  try {
    const exit = await new Promise<number | null>((resolve, reject) => {
      const worker = new Worker(WORKER_SOURCE, {
        eval: true,
        workerData: { wasm, stdinPath, stdoutPath, stderrPath },
      });
      const timer = setTimeout(() => {
        void worker.terminate();
        resolve(null);
      }, timeoutMs);
      worker.once('message', (code: number) => {
        clearTimeout(timer);
        void worker.terminate();
        resolve(code);
      });
      worker.once('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
    const ms = performance.now() - t0;
    const read = (p: string) => (existsSync(p) ? readFileSync(p) : Buffer.alloc(0));
    const out = read(stdoutPath);
    const stdout = out.subarray(0, OUTPUT_LIMIT).toString('utf8');
    const stderr = read(stderrPath)
      .subarray(0, 64 * 1024)
      .toString('utf8');
    if (exit === null) return { status: 'timeout', exitCode: null, stdout, stderr, ms };
    if (out.length > OUTPUT_LIMIT) return { status: 'output_limit', exitCode: exit, stdout, stderr, ms };
    return { status: exit === 0 ? 'ok' : 'runtime_error', exitCode: exit, stdout, stderr, ms };
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // A timed-out program's files can stay open on Windows; the OS temp cleaner gets them later.
    }
  }
}
