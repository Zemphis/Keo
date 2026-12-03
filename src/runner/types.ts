/** Result of compiling and running one program. Shared by all language runners. */
export type RunStatus =
  | 'ok' // program exited with code 0
  | 'compile_error'
  | 'runtime_error' // non-zero exit or trap (e.g. out-of-bounds, abort)
  | 'timeout'
  | 'output_limit';

export interface RunResult {
  status: RunStatus;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  /** Compiler diagnostics (empty when compilation succeeded without warnings). */
  diagnostics: string;
  timings: {
    /** Time to load the toolchain; 0 once it is warm. */
    loadMs: number;
    compileMs: number;
    runMs: number;
  };
}

export interface RunRequest {
  source: string;
  stdin?: string;
  /** Wall-clock limit for running the compiled program (not compiling). */
  timeoutMs?: number;
}

export interface ToolchainProgress {
  doneBytes: number;
  totalBytes: number;
}
