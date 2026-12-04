import { describe, expect, it } from 'vitest';
import type { BuiltLesson, Drill } from '../content/schema';
import { allowedMisses, pickQuestions } from './testOut';

const drill = (id: string): Drill => ({
  id,
  version: 1,
  type: 'mcq',
  prompt: 'Q',
  explanation: 'E',
  choices: ['a', 'b'],
  answer: 0,
});
const lesson = (id: string, drills: number) =>
  ({ id, drills: Array.from({ length: drills }, (_, i) => drill(`${id}:d${i}`)) }) as BuiltLesson;

describe('pickQuestions', () => {
  it('takes up to two drills per lesson, in lesson order, deterministically', () => {
    const lessons = [lesson('a', 5), lesson('b', 1), lesson('c', 0), lesson('d', 3)];
    const qs = pickQuestions(lessons, 42);
    expect(qs.map((q) => q.lessonId)).toEqual(['a', 'a', 'b', 'd', 'd']);
    expect(new Set(qs.map((q) => q.drill.id)).size).toBe(5);
    expect(pickQuestions(lessons, 42)).toEqual(qs);
  });
});

describe('allowedMisses', () => {
  it('allows 20% wrong, rounded down', () => {
    expect(allowedMisses(5)).toBe(1);
    expect(allowedMisses(4)).toBe(0); // 3/4 = 75% fails
    expect(allowedMisses(10)).toBe(2);
    expect(allowedMisses(1)).toBe(0);
    expect(allowedMisses(0)).toBe(0);
  });
});
