/// <reference lib="webworker" />
// Runs one compiled WASI program. This worker is cheap and disposable:
// the main thread terminates it when the program exceeds its time limit.
//
// Output is streamed to the main thread as it is written, in small batches (the program runs synchronously, so this
// is the only way to see it), which means a program that is killed for running too long still shows what it
// printed, e.g. which test the problem harness was on.
import { ConsoleStdout, File, OpenFile, WASI, WASIProcExit } from '@bjorn3/browser_wasi_shim';
import { createOutputBatcher } from '../outputBatcher';
import type { ExecMessage } from '../supervise';

export interface ExecRequest {
  wasm: Uint8Array;
  stdin: string;
  outputLimitBytes: number;
  /** Text that must reach the page as soon as it is written (the harness's per-test marker). */
  flushMarker?: string;
}

class OutputLimitExceeded extends Error {}

const post = (msg: ExecMessage) => self.postMessage(msg);

self.onmessage = async (event: MessageEvent<ExecRequest>) => {
  const { wasm, stdin, outputLimitBytes, flushMarker } = event.data;
  const decoder = { stdout: new TextDecoder(), stderr: new TextDecoder() };
  const out = createOutputBatcher((stream, text) => post({ type: 'output', stream, text }), { flushMarker });
  let written = 0;
  const sink = (stream: 'stdout' | 'stderr') => (bytes: Uint8Array) => {
    written += bytes.length;
    if (written > outputLimitBytes) throw new OutputLimitExceeded();
    out.write(stream, decoder[stream].decode(bytes, { stream: true }));
  };

  const wasi = new WASI(
    ['main'],
    [],
    [
      new OpenFile(new File(new TextEncoder().encode(stdin))),
      new ConsoleStdout(sink('stdout')),
      new ConsoleStdout(sink('stderr')),
    ],
  );

  const t0 = performance.now();
  let status: 'ok' | 'runtime_error' | 'output_limit';
  let exitCode: number | null = null;
  let trap = '';
  try {
    const module = await WebAssembly.compile(wasm as Uint8Array<ArrayBuffer>);
    const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
    exitCode = wasi.start(instance as Parameters<WASI['start']>[0]);
    status = exitCode === 0 ? 'ok' : 'runtime_error';
  } catch (e) {
    if (e instanceof OutputLimitExceeded) {
      status = 'output_limit';
    } else if (e instanceof WASIProcExit) {
      exitCode = e.code;
      status = e.code === 0 ? 'ok' : 'runtime_error';
    } else {
      // A WebAssembly trap: out-of-bounds access, unreachable (abort), stack overflow...
      trap = `\n${e instanceof Error ? e.message : String(e)}`;
      status = 'runtime_error';
    }
  }
  out.flush();
  post({ type: 'exit', status, exitCode, trap, runMs: performance.now() - t0 });
};
