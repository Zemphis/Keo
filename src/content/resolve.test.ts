import { describe, expect, it } from 'vitest';
import { problemLanguage, problemLanguages, problemText, resolveLesson } from './resolve';
import type { BuiltLesson, BuiltProblem, Card, Drill } from './schema';

const drill = (id: string, prompt: string): Drill => ({
  id,
  version: 1,
  type: 'mcq',
  prompt,
  explanation: 'x',
  choices: ['a', 'b'],
  answer: 0,
});
const card = (id: string, front: string): Card => ({ id, version: 1, type: 'basic', front, back: 'b' });

const lesson: BuiltLesson = {
  schemaVersion: 1,
  id: 'l',
  title: 'Sorting in C++',
  kind: 'concept',
  version: 1,
  trackId: 't',
  unitId: 'u',
  notes: 'C++ notes\n',
  drills: [drill('l:a', 'cpp a'), drill('l:b', 'neutral b')],
  cards: [card('l:c', 'cpp c'), card('l:d', 'neutral d')],
  variants: {
    python: {
      title: 'Sorting in Python',
      notes: 'Python notes\n',
      drills: [drill('l:a', 'py a')],
      cards: [card('l:c', 'py c')],
    },
  },
};

describe('resolveLesson', () => {
  it('shows the base lesson in C++', () => {
    const r = resolveLesson(lesson, 'cpp');
    expect(r).toMatchObject({ shown: 'cpp', fallback: false, title: 'Sorting in C++', notes: 'C++ notes\n' });
  });

  it('overrides by id in Python and keeps order and neutral items', () => {
    const r = resolveLesson(lesson, 'python');
    expect(r.shown).toBe('python');
    expect(r.title).toBe('Sorting in Python');
    expect(r.drills.map((d) => d.prompt)).toEqual(['py a', 'neutral b']);
    expect(r.cards.map((c) => (c.type === 'basic' ? c.front : ''))).toEqual(['py c', 'neutral d']);
  });

  it('falls back to C++ when the Python notes are missing', () => {
    const r = resolveLesson({ ...lesson, variants: undefined }, 'python');
    expect(r).toMatchObject({ shown: 'cpp', fallback: true, notes: 'C++ notes\n' });
  });

  it('always shows a language lesson in its own language', () => {
    const r = resolveLesson({ ...lesson, language: 'python', variants: undefined }, 'cpp');
    expect(r).toMatchObject({ shown: 'python', fallback: true });
  });
});

const problem = {
  statement: 'S',
  editorial: 'E',
  hints: ['1', '2', '3'],
  starter: { cpp: 'c', python: 'p' },
  solution: { cpp: 'c', python: 'p' },
  python: { function: 'f', timeLimitMs: 6000, statement: 'PS', hints: ['p1', 'p2', 'p3'] },
} as unknown as BuiltProblem;

describe('problems', () => {
  it('lists languages and picks the preferred one when available', () => {
    expect(problemLanguages(problem)).toEqual(['cpp', 'python']);
    expect(problemLanguage(problem, 'python')).toBe('python');
    const cppOnly = { ...problem, starter: { cpp: 'c' }, solution: { cpp: 'c' } } as BuiltProblem;
    expect(problemLanguage(cppOnly, 'python')).toBe('cpp');
  });

  it('uses Python wording where given', () => {
    expect(problemText(problem, 'python')).toEqual({ statement: 'PS', editorial: 'E', hints: ['p1', 'p2', 'p3'] });
    expect(problemText(problem, 'cpp')).toEqual({ statement: 'S', editorial: 'E', hints: ['1', '2', '3'] });
  });
});
