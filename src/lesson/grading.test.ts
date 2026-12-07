import { describe, expect, it } from 'vitest';
import {
  correctAnswerText,
  emptyAnswer,
  gradeDrill,
  isAnswerReady,
  normalizeOutput,
  shuffleOrder,
  type DrillOf,
} from './grading';

const base = { version: 1, prompt: 'Q', explanation: 'E' };
const mcq: DrillOf<'mcq'> = { ...base, id: 'l:mcq', type: 'mcq', choices: ['a', 'b', 'c'], answer: 1 };
const pick: DrillOf<'complexity-pick'> = {
  ...base,
  id: 'l:pick',
  type: 'complexity-pick',
  language: 'cpp',
  measure: 'time',
  choices: ['O(1)', 'O(n)'],
  answer: 1,
};
const blank: DrillOf<'fill-blank'> = {
  ...base,
  id: 'l:blank',
  type: 'fill-blank',
  text: '___ and ___',
  blanks: [['O(n)', 'linear'], ['Hash Map']],
};
const order: DrillOf<'order-lines'> = {
  ...base,
  id: 'l:order',
  type: 'order-lines',
  language: 'cpp',
  lines: ['for (;;) {', '}', 'x++;', '}'],
};
const predict: DrillOf<'predict-output'> = {
  ...base,
  id: 'l:out',
  type: 'predict-output',
  language: 'cpp',
  code: '',
  answer: '3 0\n4\n',
};

describe('gradeDrill', () => {
  it('grades multiple choice by index', () => {
    expect(gradeDrill(mcq, { type: 'mcq', choice: 1 }).correct).toBe(true);
    expect(gradeDrill(mcq, { type: 'mcq', choice: 0 }).correct).toBe(false);
    expect(gradeDrill(pick, { type: 'complexity-pick', choice: 1 }).correct).toBe(true);
  });

  it('accepts any listed answer per blank, ignoring case and spacing', () => {
    expect(gradeDrill(blank, { type: 'fill-blank', blanks: [' Linear ', 'hash   map'] })).toEqual({
      correct: true,
      blanks: [true, true],
    });
    expect(gradeDrill(blank, { type: 'fill-blank', blanks: ['o(n)', 'set'] })).toEqual({
      correct: false,
      blanks: [true, false],
    });
  });

  it('compares order-lines by text so identical lines are interchangeable', () => {
    expect(gradeDrill(order, { type: 'order-lines', order: [0, 3, 2, 1] }).correct).toBe(true);
    const wrong = gradeDrill(order, { type: 'order-lines', order: [0, 2, 1, 3] });
    expect(wrong).toEqual({ correct: false, lines: [true, false, false, true] });
  });

  it('compares program output ignoring trailing spaces and newlines', () => {
    expect(gradeDrill(predict, { type: 'predict-output', text: '3 0  \r\n4' }).correct).toBe(true);
    expect(gradeDrill(predict, { type: 'predict-output', text: '3  0\n4' }).correct).toBe(false);
    expect(gradeDrill(predict, { type: 'predict-output', text: '3 0 4' }).correct).toBe(false);
  });

  it('rejects an answer of the wrong type', () => {
    expect(() => gradeDrill(mcq, { type: 'predict-output', text: '' })).toThrow();
  });
});

describe('answers', () => {
  it('starts empty and is ready once complete', () => {
    expect(isAnswerReady(emptyAnswer(mcq))).toBe(false);
    expect(isAnswerReady({ type: 'mcq', choice: 0 })).toBe(true);
    expect(isAnswerReady(emptyAnswer(blank))).toBe(false);
    expect(isAnswerReady({ type: 'fill-blank', blanks: ['x', ' '] })).toBe(false);
    expect(isAnswerReady({ type: 'fill-blank', blanks: ['x', 'y'] })).toBe(true);
    expect(isAnswerReady(emptyAnswer(predict))).toBe(false);
    expect(isAnswerReady(emptyAnswer(order, [1, 0, 2, 3]))).toBe(true);
  });

  it('writes out the correct answer', () => {
    expect(correctAnswerText(mcq)).toBe('b');
    expect(correctAnswerText(blank)).toBe('O(n), Hash Map');
    expect(correctAnswerText(predict)).toBe('3 0\n4');
    expect(normalizeOutput('a \n\n')).toBe('a');
  });
});

describe('shuffleOrder', () => {
  it('is deterministic per seed, keeps every line and never starts solved', () => {
    const lines = ['a', 'b', 'c', 'd'];
    for (let seed = 0; seed < 200; seed++) {
      const out = shuffleOrder(lines, seed);
      expect([...out].sort()).toEqual([0, 1, 2, 3]);
      expect(out).not.toEqual([0, 1, 2, 3]);
      expect(shuffleOrder(lines, seed)).toEqual(out);
    }
  });

  it('treats identical lines as interchangeable', () => {
    const lines = ['}', '}', 'x'];
    for (let seed = 0; seed < 50; seed++) {
      const out = shuffleOrder(lines, seed);
      expect(out.map((i) => lines[i])).not.toEqual(lines);
    }
  });
});
