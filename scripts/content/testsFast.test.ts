import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { parseTestsFast } from './load.ts';

const same = (text: string) => expect(parseTestsFast(text)).toEqual(parse(text));

describe('parseTestsFast', () => {
  it('matches the YAML parser on the usual shapes', () => {
    same(`- name: example 1
  args: [[1, -2, 3.5], 'it''s', "q\\"x"]
  expected: [true, false, null]
  hidden: false
- name: 'quoted: name'
  args:
    [
      [
        'a',
        'b',
      ],
      7,
    ]
  expected: 0
  hidden: true
  explanation: plain text here
`);
  });

  it('falls back on anything unusual', () => {
    expect(parseTestsFast('- name: x\n  args: [a, b]\n  expected: 1\n')).toBeNull(); // unquoted strings
    expect(parseTestsFast('- name: x\n  args: [1]\n  expected: 1 # comment\n')).toBeNull();
    expect(parseTestsFast('- name: x\n  args: [1]\n  explanation: >-\n    folded\n')).toBeNull();
    expect(parseTestsFast('- name: 42\n  args: [1]\n  expected: 1\n')).toBeNull(); // a number, not a string
    expect(parseTestsFast('- args: [{a: 1}]\n  expected: 1\n')).toBeNull();
    expect(parseTestsFast('tests:\n  - name: x\n')).toBeNull();
  });
});
