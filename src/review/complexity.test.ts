import { describe, expect, it } from 'vitest';
import { canonicalComplexity, complexityMatches, sameCode } from './complexity';

describe('complexityMatches', () => {
  it.each([
    ['n', 'O(n)'],
    ['O(n)', 'O(n) average'],
    ['o(n)', 'O(n) amortized'],
    ['n^2', 'O(n^2)'],
    ['O(n²)', 'O(n^2)'],
    ['n**2', 'O(n^2)'],
    ['n ^ 2', 'O(n^2)'],
    ['n log n', 'O(n log n)'],
    ['nlogn', 'O(n log n)'],
    ['n*log(n)', 'O(n log n)'],
    ['O(n lg n)', 'O(n log n)'],
    ['log n · n', 'O(n log n)'],
    ['m*n', 'O(n · m)'],
    ['n m', 'O(n · m)'],
    ['O(E + V)', 'O(V + E)'],
    ['constant', 'O(1)'],
    ['1', 'O(1) extra space'],
    ['linear', 'O(n)'],
    ['log_2 n', 'O(log n)'],
    ['2^n', 'O(2^n)'],
    ['O(n + k)', 'O(k+n)'],
  ])('%s matches %s', (answer, expected) => {
    expect(complexityMatches(answer, expected)).toBe(true);
  });

  it.each([
    ['n', 'O(n^2)'],
    ['log n', 'O(n)'],
    ['n log n', 'O(n)'],
    ['', 'O(1)'],
    ['n^2', 'O(2^n)'],
    ['V', 'O(V + E)'],
  ])('%s does not match %s', (answer, expected) => {
    expect(complexityMatches(answer, expected)).toBe(false);
  });

  it('canonicalises to a stable form', () => {
    expect(canonicalComplexity('O(n · m) worst case')).toBe('mn');
  });
});

describe('sameCode', () => {
  it('ignores whitespace only', () => {
    expect(sameCode('for (int x : v) s += x;', 'for (int x:v)\n  s += x;')).toBe(true);
    expect(sameCode('a+b', 'a-b')).toBe(false);
    expect(sameCode('   ', '')).toBe(false);
  });
});
