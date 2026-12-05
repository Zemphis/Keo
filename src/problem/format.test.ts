import { describe, expect, it } from 'vitest';
import { formatArgs, formatMs, formatSignature, formatValue } from './format';

describe('format', () => {
  it('formats values readably', () => {
    expect(formatValue([[1, 2], [], ['a,b']])).toBe('[[1, 2], [], ["a,b"]]');
    expect(formatValue('x"y')).toBe('"x\\"y"');
    expect(formatValue(true)).toBe('true');
    expect(formatValue(undefined)).toBe('');
  });

  it('names arguments and spells the signature', () => {
    const sig = {
      function: 'f',
      returns: 'int',
      params: [
        { name: 'v', type: 'vector<int>' },
        { name: 'k', type: 'int' },
      ],
    };
    expect(formatArgs(sig, [[1], 2])).toEqual([
      { name: 'v', value: '[1]' },
      { name: 'k', value: '2' },
    ]);
    expect(formatSignature(sig)).toBe('int f(vector<int> v, int k)');
  });

  it('formats durations', () => {
    expect(formatMs(12.4)).toBe('12 ms');
    expect(formatMs(1240)).toBe('1.24 s');
  });
});
