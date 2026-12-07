import { describe, expect, it } from 'vitest';
import { formatPythonSignature, pythonSignature, pythonTimeLimit, snakeCase } from './language';

describe('language helpers', () => {
  it('snake_cases C++ names', () => {
    expect(snakeCase('twoSum')).toBe('two_sum');
    expect(snakeCase('maxXORPair')).toBe('max_xor_pair');
    expect(snakeCase('k')).toBe('k');
    expect(snakeCase('already_snake')).toBe('already_snake');
    expect(snakeCase('parse2DGrid')).toBe('parse2_d_grid');
  });

  it('spells signatures in Python', () => {
    const sig = pythonSignature({
      function: 'longestRun',
      returns: 'vector<vector<double>>',
      params: [
        { name: 'readings', type: 'vector<long long>' },
        { name: 'label', type: 'string' },
        { name: 'ok', type: 'bool' },
      ],
    });
    expect(formatPythonSignature(sig)).toBe(
      'def longest_run(readings: list[int], label: str, ok: bool) -> list[list[float]]',
    );
    expect(
      pythonSignature({ function: 'f', returns: 'int', params: [{ name: 'from', type: 'int' }] }).params[0].name,
    ).toBe('from_');
    expect(pythonSignature({ function: 'f', returns: 'void', params: [] }, 'g')).toMatchObject({
      function: 'g',
      returns: null,
    });
  });

  it('scales the time limit, unless overridden', () => {
    expect(pythonTimeLimit(2000)).toBe(6000);
    expect(pythonTimeLimit(2000, 4000)).toBe(4000);
    expect(pythonTimeLimit(20_000)).toBe(30_000);
  });
});
