import { describe, expect, it } from 'vitest';
import type { BuiltProblem } from '../content/schema';
import { buildProblemRun, gradeProblemRun, testsFor } from './problemRun';
import type { RunResult } from './types';

const problem: Pick<BuiltProblem, 'signature' | 'compare' | 'tests' | 'timeLimitMs'> = {
  signature: { function: 'twice', returns: 'int', params: [{ name: 'x', type: 'int' }] },
  compare: { mode: 'exact' },
  timeLimitMs: 1000,
  tests: [
    { name: 'one', args: [1], expected: 2, hidden: false },
    { name: 'two', args: [2], expected: 4, hidden: false },
    { args: [3], expected: 6, hidden: true },
    { args: [4], expected: 8, hidden: true },
  ],
};

const out = (i: number, result?: unknown, printed = '') =>
  `\x1eKEO:BEGIN ${i}\n${printed}` + (result === undefined ? '' : `\n\x1eKEO:RESULT ${i} ${JSON.stringify(result)}\n`);

const run = (status: RunResult['status'], stdout: string, extra: Partial<RunResult> = {}): RunResult => ({
  status,
  exitCode: status === 'ok' ? 0 : null,
  stdout,
  stderr: '',
  diagnostics: '',
  timings: { loadMs: 0, compileMs: 100, runMs: 10 },
  ...extra,
});

describe('testsFor / buildProblemRun', () => {
  it('runs the visible tests, submits all of them', () => {
    expect(testsFor(problem, 'run').map((t) => t.index)).toEqual([0, 1]);
    expect(testsFor(problem, 'submit').map((t) => t.index)).toEqual([0, 1, 2, 3]);
  });

  it('feeds the selected tests and sets per-test and total limits', () => {
    const req = buildProblemRun(problem, 'int twice(int x) { return 2 * x; }', 'run');
    expect(req.stdin).toBe('2\n[1]\n[2]\n');
    expect(req.source).toContain('#line 1 "solution.cpp"\nint twice');
    expect(req.step).toMatchObject({ timeoutMs: 1000, marker: '\x1eKEO:BEGIN ' });
    expect(req.timeoutMs).toBe(2 * 1000 + 2000);
  });
});

describe('gradeProblemRun', () => {
  it('accepts when every test passes, keeping what each test printed', () => {
    const r = gradeProblemRun(problem, 'submit', run('ok', out(0, 2, 'hi') + out(1, 4) + out(2, 6) + out(3, 8)));
    expect(r).toMatchObject({ outcome: 'accepted', passed: 4, total: 4 });
    expect(r.tests[0]).toMatchObject({ verdict: 'passed', actual: 2, stdout: 'hi', name: 'one' });
    expect(r.tests[2]).toMatchObject({ hidden: true, index: 2 });
  });

  it('reports a wrong answer with the actual value', () => {
    const r = gradeProblemRun(problem, 'run', run('ok', out(0, 2) + out(1, 5)));
    expect(r.outcome).toBe('wrong_answer');
    expect(r.tests[1]).toMatchObject({ verdict: 'failed', expected: 4, actual: 5 });
    expect(r.passed).toBe(1);
  });

  it('blames the test that was running when the program crashed or timed out', () => {
    const crash = gradeProblemRun(problem, 'submit', run('runtime_error', out(0, 2) + out(1)));
    expect(crash.outcome).toBe('runtime_error');
    expect(crash.tests.map((t) => t.verdict)).toEqual(['passed', 'runtime_error', 'not_run', 'not_run']);

    const slow = gradeProblemRun(problem, 'submit', run('timeout', out(0, 2) + out(1, 4) + out(2, undefined, 'x')));
    expect(slow.outcome).toBe('timeout');
    expect(slow.tests.map((t) => t.verdict)).toEqual(['passed', 'passed', 'timeout', 'not_run']);
    expect(slow.tests[2].stdout).toBe('x');
  });

  it('blames the first test when the program stops before starting any', () => {
    const r = gradeProblemRun(problem, 'run', run('output_limit', ''));
    expect(r.outcome).toBe('output_limit');
    expect(r.tests.map((t) => t.verdict)).toEqual(['output_limit', 'not_run']);
  });

  it('treats a program that exits early without error as a runtime error', () => {
    const r = gradeProblemRun(problem, 'run', run('ok', out(0, 2)));
    expect(r.outcome).toBe('runtime_error');
    expect(r.tests[1].verdict).toBe('runtime_error');
  });

  it('marks every test not run on a compile error, with parsed diagnostics', () => {
    const r = gradeProblemRun(
      problem,
      'run',
      run('compile_error', '', { diagnostics: "solution.cpp:1:5: error: expected ';'\n1 error generated.\n" }),
    );
    expect(r.outcome).toBe('compile_error');
    expect(r.tests.every((t) => t.verdict === 'not_run')).toBe(true);
    expect(r.diagnostics[0]).toMatchObject({ line: 1, column: 5 });
  });

  it('compares unordered results and doubles leniently', () => {
    const p = {
      ...problem,
      signature: { function: 'f', returns: 'vector<double>', params: [{ name: 'x', type: 'int' }] },
      compare: { mode: 'unordered' as const },
      tests: [{ args: [1], expected: [0.5, 1.25], hidden: false }],
    };
    expect(gradeProblemRun(p, 'run', run('ok', out(0, [1.2500000001, 0.5]))).outcome).toBe('accepted');
  });
});
