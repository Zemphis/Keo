/// <reference lib="webworker" />
// Runs one compiled WASI program. This worker is cheap and disposable:
// the main thread terminates it when the program exceeds its time limit.
//
// Output is streamed to the main thread as it is written (the program runs synchronously, so this is the only way
// to see it), which means a program that is killed for running too long still shows what it printed, e.g. which
// test the problem harness was on.
import { ConsoleStdout, File, OpenFile, WASI, WASIProcExit } from '@bjorn3/browser_wasi_shim';

export interface ExecRequest {
  wasm: Uint8Array;
  stdin: string;
  outputLimitBytes: number;
}

export type ExecMessage =
  | { type: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | {
      type: 'exit';
      status: 'ok' | 'runtime_error' | 'output_limit';
      exitCode: number | null;
      /** Extra text for stderr, e.g. the WebAssembly trap message. */
      trap: string;
      runMs: number;
    };

class OutputLimitExceeded extends Error {}

const post = (msg: ExecMessage) => self.postMessage(msg);

self.onmessage = async (event: MessageEvent<ExecRequest>) => {
  const { wasm, stdin, outputLimitBytes } = event.data;
  const decoder = { stdout: new TextDecoder(), stderr: new TextDecoder() };
  let written = 0;
  const sink = (stream: 'stdout' | 'stderr') => (bytes: Uint8Array) => {
    written += bytes.length;
    if (written > outputLimitBytes) throw new OutputLimitExceeded();
    const text = decoder[stream].decode(bytes, { stream: true });
    if (text) post({ type: 'output', stream, text });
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
  post({ type: 'exit', status, exitCode, trap, runMs: performance.now() - t0 });
};
