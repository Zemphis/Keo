// Compiles and runs generated harnesses with the real toolchain. Needs the precompiled header
// (npm run build:pch); skipped without it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Signature } from '../../src/content/schema.ts';
import {
  buildCppHarness,
  encodeTestInput,
  parseHarnessOutput,
  resultsEqual,
  resultType,
} from '../../src/runner/harness/cppHarness.ts';
import { compileCpp, execWasm } from './cppNode.ts';

const root = join(import.meta.dirname, '..', '..');
const hasPch = existsSync(join(root, 'public', 'toolchain', 'stl.h.pch'));

async function run(source: string, signature: Signature, args: unknown[][], output?: string) {
  const compiled = await compileCpp(root, buildCppHarness(source, { signature, output }));
  if (!compiled.ok) throw new Error(compiled.diagnostics);
  const exec = await execWasm(compiled.wasm, encodeTestInput(args.map((a) => ({ args: a }))), 5000);
  return { exec, outputs: parseHarnessOutput(exec.stdout) };
}

describe.skipIf(!hasPch)('C++ harness', { timeout: 120_000 }, () => {
  it('round-trips strings, chars, bools, doubles and nested lists, and separates user output', async () => {
    const sig: Signature = {
      function: 'echo',
      returns: 'vector<string>',
      params: [
        { name: 's', type: 'string' },
        { name: 'c', type: 'char' },
        { name: 'b', type: 'bool' },
        { name: 'd', type: 'double' },
        { name: 'g', type: 'vector<vector<long long>>' },
      ],
    };
    const src = `vector<string> echo(const string& s, char c, bool b, double d, vector<vector<long long>>& g) {
  cout << "debug " << s.size();
  long long sum = 0; for (auto& r : g) for (auto x : r) sum += x;
  return {s, string(1, c), b ? "yes" : "no", to_string(d * 2), to_string(sum)};
}`;
    const tricky = 'quote " back \\ tab \t nl \n end';
    const { exec, outputs } = await run(src, sig, [
      [tricky, 'x', true, 1.25, [[1, 2], [], [9007199254740991]]],
      ['', ' ', false, -0.5, []],
    ]);
    expect(exec.status).toBe('ok');
    expect(outputs[0]).toEqual({
      stdout: `debug ${tricky.length}`,
      result: [tricky, 'x', 'yes', '2.500000', String(9007199254740991 + 3)],
    });
    expect(outputs[1].result).toEqual(['', ' ', 'no', '-1.000000', '0']);
  });

  it('checks the output parameter of a void function and maps compile errors to the user line', async () => {
    const sig: Signature = { function: 'fill', returns: 'void', params: [{ name: 'v', type: 'vector<double>' }] };
    const { outputs } = await run('void fill(vector<double>& v) { for (auto& x : v) x /= 3; }', sig, [[[1, 2]]], 'v');
    const type = resultType({ signature: sig, output: 'v' });
    expect(resultsEqual(type, [0.3333333, 0.6666667], outputs[0].result, 'exact')).toBe(true);
    expect(resultsEqual(type, [0.34, 0.6666667], outputs[0].result, 'exact')).toBe(false);

    const bad = await compileCpp(
      root,
      buildCppHarness('void fill(vector<double>& v) {\n  oops;\n}', { signature: sig, output: 'v' }),
    );
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics).toMatch(/solution\.cpp:2:\d+: error/);
  });

  it('reports a crash partway through', async () => {
    const sig: Signature = { function: 'f', returns: 'int', params: [{ name: 'x', type: 'int' }] };
    const { exec, outputs } = await run('int f(int x) { if (x == 2) abort(); return x * 10; }', sig, [[1], [2], [3]]);
    expect(exec.status).toBe('runtime_error');
    expect(outputs[0].result).toBe(10);
    expect(outputs[1].result).toBeUndefined();
    expect(outputs[2]).toBeUndefined();
  });
});

describe('resultsEqual', () => {
  const type = resultType({
    signature: { function: 'f', returns: 'vector<vector<int>>', params: [{ name: 'x', type: 'int' }] },
  });
  it('ignores top-level order only in unordered mode', () => {
    expect(resultsEqual(type, [[1, 2], [3]], [[3], [1, 2]], 'unordered')).toBe(true);
    expect(resultsEqual(type, [[1, 2], [3]], [[3], [2, 1]], 'unordered')).toBe(false);
    expect(resultsEqual(type, [[1, 2], [3]], [[3], [1, 2]], 'exact')).toBe(false);
  });
});
