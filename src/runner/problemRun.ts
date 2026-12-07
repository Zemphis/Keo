// Running a learner's solution against a problem's tests: build the harness, run it, and grade each test.
// "Run" uses the visible tests (the examples); "Submit" uses every test, hidden ones included.
import type { BuiltProblem, ProblemTest } from '../content/schema';
import { parseDiagnostics, type Diagnostic } from './diagnostics';
import type { Language } from '../content/language';
import { buildCppHarness } from './harness/cppHarness';
import { encodeTestInput, parseHarnessOutput, resultsEqual, resultType, TEST_START_MARKER } from './harness/protocol';
import { buildPythonHarness } from './harness/pyHarness';
import type { RunRequest, RunResult, ToolchainProgress } from './types';

export type RunMode = 'run' | 'submit';

export type TestVerdict = 'passed' | 'failed' | 'runtime_error' | 'timeout' | 'output_limit' | 'not_run';

/** The overall result. Matches submissions.status, plus output_limit (stored as runtime_error). */
export type ProblemOutcome =
  'accepted' | 'wrong_answer' | 'compile_error' | 'runtime_error' | 'timeout' | 'output_limit';

export interface TestReport {
  /** Index in the problem's test list. */
  index: number;
  name?: string;
  hidden: boolean;
  args: unknown[];
  expected: unknown;
  /** What the function returned; undefined when it never returned. */
  actual?: unknown;
  /** What the learner's code printed during this test. */
  stdout: string;
  verdict: TestVerdict;
  explanation?: string;
}

export interface ProblemReport {
  mode: RunMode;
  outcome: ProblemOutcome;
  tests: TestReport[];
  passed: number;
  total: number;
  diagnostics: Diagnostic[];
  /** clang's full output (errors and warnings). */
  compilerOutput: string;
  /** Everything the program wrote to stderr. */
  stderr: string;
  timings: RunResult['timings'];
}

/** Extra time for the first test, covering starting the program (instantiating the WebAssembly module). */
const FIRST_TEST_GRACE_MS = 2000;
/** Upper bound for a whole run, however many tests. */
const MAX_TOTAL_MS = 120_000;

export function testsFor(problem: Pick<BuiltProblem, 'tests'>, mode: RunMode): { test: ProblemTest; index: number }[] {
  return problem.tests.map((test, index) => ({ test, index })).filter(({ test }) => mode === 'submit' || !test.hidden);
}

type RunnableProblem = Pick<BuiltProblem, 'signature' | 'compare' | 'tests' | 'timeLimitMs' | 'python'>;

/** The per-test time limit in a language (Python's is longer; see language.ts). */
export function timeLimitFor(problem: Pick<BuiltProblem, 'timeLimitMs' | 'python'>, language: Language): number {
  return language === 'python' && problem.python ? problem.python.timeLimitMs : problem.timeLimitMs;
}

/** The program and input that run `code` against the mode's tests. */
export function buildProblemRun(
  problem: RunnableProblem,
  code: string,
  mode: RunMode,
  language: Language = 'cpp',
): RunRequest {
  const tests = testsFor(problem, mode).map((t) => t.test);
  const opts = { signature: problem.signature, output: problem.compare.output };
  const limit = timeLimitFor(problem, language);
  return {
    source:
      language === 'python'
        ? buildPythonHarness(code, { ...opts, pyFunction: problem.python?.function })
        : buildCppHarness(code, opts),
    stdin: encodeTestInput(tests),
    timeoutMs: Math.min(MAX_TOTAL_MS, limit * Math.max(1, tests.length) + FIRST_TEST_GRACE_MS),
    step: { marker: TEST_START_MARKER, timeoutMs: limit, firstStepGraceMs: FIRST_TEST_GRACE_MS },
  };
}

/** Grades a finished run. */
export function gradeProblemRun(
  problem: Pick<BuiltProblem, 'signature' | 'compare' | 'tests'>,
  mode: RunMode,
  run: RunResult,
  language: Language = 'cpp',
): ProblemReport {
  const selected = testsFor(problem, mode);
  const diagnostics = parseDiagnostics(run.diagnostics, language);
  const base = {
    mode,
    total: selected.length,
    diagnostics,
    compilerOutput: run.diagnostics,
    stderr: run.stderr,
    timings: run.timings,
  };
  const report = (t: ProblemTest, index: number, verdict: TestVerdict, extra: Partial<TestReport> = {}) => ({
    index,
    name: t.name,
    hidden: t.hidden,
    args: t.args,
    expected: t.expected,
    stdout: '',
    verdict,
    explanation: t.explanation,
    ...extra,
  });

  if (run.status === 'compile_error') {
    return {
      ...base,
      outcome: 'compile_error',
      passed: 0,
      tests: selected.map(({ test, index }) => report(test, index, 'not_run')),
    };
  }

  const type = resultType({ signature: problem.signature, output: problem.compare.output });
  const outputs = parseHarnessOutput(run.stdout);
  // The test the program was on when it stopped (started, never returned) takes the blame for a crash or timeout.
  const stoppedIn = outputs.findIndex((o) => o && o.result === undefined);
  const stopVerdict: TestVerdict =
    run.status === 'timeout' ? 'timeout' : run.status === 'output_limit' ? 'output_limit' : 'runtime_error';

  const tests = selected.map(({ test, index }, i): TestReport => {
    const got = outputs[i];
    if (got && got.result !== undefined) {
      const ok = resultsEqual(type, test.expected, got.result, problem.compare.mode);
      return report(test, index, ok ? 'passed' : 'failed', { actual: got.result, stdout: got.stdout });
    }
    if (got) return report(test, index, stopVerdict, { stdout: got.stdout });
    // Never reached. If nothing was started at all, the program died before the first test.
    if (stoppedIn < 0 && i === outputs.length) return report(test, index, stopVerdict);
    return report(test, index, 'not_run');
  });

  const firstBad = tests.find((t) => t.verdict !== 'passed');
  const outcome: ProblemOutcome = !firstBad
    ? 'accepted'
    : firstBad.verdict === 'failed'
      ? 'wrong_answer'
      : firstBad.verdict === 'not_run' || firstBad.verdict === 'passed'
        ? 'runtime_error'
        : firstBad.verdict;
  return { ...base, outcome, passed: tests.filter((t) => t.verdict === 'passed').length, tests };
}

interface Runner {
  run(req: RunRequest, onProgress?: (p: ToolchainProgress) => void): Promise<RunResult>;
}

/** Compiles `code` with the harness, runs the mode's tests and grades them. */
export async function runProblem(
  runner: Runner,
  problem: RunnableProblem,
  code: string,
  mode: RunMode,
  onProgress?: (p: ToolchainProgress) => void,
  language: Language = 'cpp',
): Promise<ProblemReport> {
  const result = await runner.run(buildProblemRun(problem, code, mode, language), onProgress);
  return gradeProblemRun(problem, mode, result, language);
}
