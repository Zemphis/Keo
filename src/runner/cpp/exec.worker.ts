/// <reference lib="webworker" />
// Runs one compiled WASI program. This worker is cheap and disposable:
// the main thread terminates it when the program exceeds its time limit.
import { ConsoleStdout, File, OpenFile, WASI, WASIProcExit } from '@bjorn3/browser_wasi_shim';

export interface ExecRequest {
  wasm: Uint8Array;
  stdin: string;
  outputLimitBytes: number;
}

export interface ExecResponse {
  status: 'ok' | 'runtime_error' | 'output_limit';
  exitCode: number | null;
  stdout: string;
  stderr: string;
  runMs: number;
}

class OutputLimitExceeded extends Error {}

self.onmessage = async (event: MessageEvent<ExecRequest>) => {
  const { wasm, stdin, outputLimitBytes } = event.data;
  const decoder = { out: new TextDecoder(), err: new TextDecoder() };
  let stdout = '';
  let stderr = '';
  let written = 0;
  const sink = (which: 'out' | 'err') => (bytes: Uint8Array) => {
    written += bytes.length;
    if (written > outputLimitBytes) throw new OutputLimitExceeded();
    const text = decoder[which].decode(bytes, { stream: true });
    if (which === 'out') stdout += text;
    else stderr += text;
  };

  const wasi = new WASI(
    ['main'],
    [],
    [
      new OpenFile(new File(new TextEncoder().encode(stdin))),
      new ConsoleStdout(sink('out')),
      new ConsoleStdout(sink('err')),
    ],
  );

  const t0 = performance.now();
  let result: Omit<ExecResponse, 'stdout' | 'stderr' | 'runMs'>;
  try {
    const module = await WebAssembly.compile(wasm as Uint8Array<ArrayBuffer>);
    const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
    const code = wasi.start(instance as Parameters<WASI['start']>[0]);
    result = { status: code === 0 ? 'ok' : 'runtime_error', exitCode: code };
  } catch (e) {
    if (e instanceof OutputLimitExceeded) {
      result = { status: 'output_limit', exitCode: null };
    } else if (e instanceof WASIProcExit) {
      result = { status: e.code === 0 ? 'ok' : 'runtime_error', exitCode: e.code };
    } else {
      // A WebAssembly trap: out-of-bounds access, unreachable (abort), stack overflow...
      stderr += `\n${e instanceof Error ? e.message : String(e)}`;
      result = { status: 'runtime_error', exitCode: null };
    }
  }
  const response: ExecResponse = { ...result, stdout, stderr, runMs: performance.now() - t0 };
  self.postMessage(response);
};
