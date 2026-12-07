// The Python harness run under Node with the same Pyodide build and support module as the browser.
import { afterAll, describe, expect, it } from 'vitest';
import type { Signature } from '../../src/content/schema.ts';
import { parseDiagnostics } from '../../src/runner/diagnostics.ts';
import { encodeTestInput, parseHarnessOutput } from '../../src/runner/harness/protocol.ts';
import { buildPythonHarness } from '../../src/runner/harness/pyHarness.ts';
import { runPython, stopPython } from './pyNode.ts';

afterAll(() => stopPython());

const sig: Signature = {
  function: 'scaleAll',
  returns: 'vector<double>',
  params: [
    { name: 'values', type: 'vector<int>' },
    { name: 'factor', type: 'double' },
  ],
};
const run = (code: string, tests: { args: unknown[] }[], signature = sig, output?: string) =>
  runPython(buildPythonHarness(code, { signature, output }), encodeTestInput(tests), 20_000);

describe('python harness', { timeout: 60_000 }, () => {
  it('calls the snake_case function, converts doubles and reports results and prints', async () => {
    const r = await run(
      'def scale_all(values, factor):\n    print("factor is", type(factor).__name__)\n    return [v * factor for v in values]\n',
      [{ args: [[1, 2], 2] }, { args: [[], 0.5] }],
    );
    expect(r.status).toBe('ok');
    expect(parseHarnessOutput(r.stdout)).toEqual([
      { stdout: 'factor is float\n', result: [2, 4] },
      { stdout: 'factor is float\n', result: [] },
    ]);
  });

  it('accepts tuples, sets and generators as lists', async () => {
    const r = await run('def scale_all(values, factor):\n    return (v * factor for v in values)\n', [
      { args: [[3], 1] },
    ]);
    expect(parseHarnessOutput(r.stdout)[0].result).toEqual([3]);
  });

  it('in-place problems: mutate the argument or return the new value', async () => {
    const inPlace: Signature = {
      function: 'dropZeros',
      returns: 'void',
      params: [{ name: 'xs', type: 'vector<int>' }],
    };
    const mutate = await run(
      'def drop_zeros(xs):\n    xs[:] = [x for x in xs if x]\n',
      [{ args: [[0, 1, 0, 2]] }],
      inPlace,
      'xs',
    );
    expect(parseHarnessOutput(mutate.stdout)[0].result).toEqual([1, 2]);
    const ret = await run(
      'def drop_zeros(xs):\n    return [x for x in xs if x]\n',
      [{ args: [[0, 3]] }],
      inPlace,
      'xs',
    );
    expect(parseHarnessOutput(ret.stdout)[0].result).toEqual([3]);
  });

  it("reports syntax errors at the learner's line", async () => {
    const r = await run('def scale_all(values, factor)\n    return values\n', [{ args: [[1], 1] }]);
    expect(r.status).toBe('compile_error');
    expect(parseDiagnostics(r.diagnostics, 'python')[0]).toMatchObject({
      line: 1,
      inHarness: false,
      severity: 'error',
    });
  });

  it('a missing function is a harness error naming the expected signature', async () => {
    const r = await run('def scaleAll(values, factor):\n    return values\n', [{ args: [[1], 1] }]);
    expect(r.status).toBe('compile_error');
    const [d] = parseDiagnostics(r.diagnostics, 'python');
    expect(d).toMatchObject({ inHarness: true, line: null });
    expect(d.message).toContain('scale_all(values, factor)');
  });

  it("a crash keeps earlier results and shows only the learner's traceback", async () => {
    const r = await run('def scale_all(values, factor):\n    return [values[5]]\n', [{ args: [[1], 1] }]);
    expect(r.status).toBe('runtime_error');
    expect(r.stderr).toContain('File "solution.py", line 2, in scale_all');
    expect(r.stderr).toContain('IndexError');
    expect(r.stderr).not.toContain('harness.py');
    expect(r.stderr).not.toContain('_keo');
  });

  it('stops a program that runs too long', async () => {
    const r = await runPython('while True:\n    pass\n', '', 1500);
    expect(r.status).toBe('timeout');
    // And the next program gets a fresh interpreter.
    expect((await runPython('print(1 + 1)\n', '', 20_000)).stdout).toBe('2\n');
  });
});
