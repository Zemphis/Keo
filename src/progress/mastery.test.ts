import { describe, expect, it } from 'vitest';
import type { CurriculumIndex } from '../content/schema';
import { trackMastery } from './mastery';

const lesson = (id: string, cardCount: number) => ({
  id,
  title: id,
  kind: 'concept' as const,
  hasProblem: false,
  hasPython: false,
  drillCount: 1,
  cardCount,
});

const INDEX: CurriculumIndex = {
  schemaVersion: 1,
  tracks: [
    {
      id: 'dsa',
      title: 'DSA',
      description: '',
      units: [{ id: 'u1', title: 'U1', lessons: [lesson('dsa/u1/a', 2), lesson('dsa/u1/b', 3)] }],
    },
    { id: 'sd', title: 'Design', description: '', units: [{ id: 'u2', title: 'U2', lessons: [lesson('sd/u2/c', 1)] }] },
  ],
};

const card = (card_id: string, state: number, scheduled_days: number) => ({ card_id, state, scheduled_days });

describe('trackMastery', () => {
  it('counts completed lessons and mature cards per track', () => {
    const out = trackMastery(INDEX, new Map([['dsa/u1/a', { status: 'completed' as const }]]), [
      card('dsa/u1/a:one', 2, 30), // mature
      card('dsa/u1/a:two', 2, 20), // review, but not mature yet
      card('dsa/u1/b:one', 0, 0), // new
      card('dsa/u1/a:problem', 2, 60), // problems aren't cards
      card('gone/u9/z:one', 2, 90), // lesson no longer published
    ]);
    expect(out).toEqual([
      { id: 'dsa', title: 'DSA', lessons: { done: 1, total: 2 }, cards: { mature: 1, started: 3, total: 5 } },
      { id: 'sd', title: 'Design', lessons: { done: 0, total: 1 }, cards: { mature: 0, started: 0, total: 1 } },
    ]);
  });

  it("caps a lesson's cards at its current card count", () => {
    const out = trackMastery(INDEX, new Map(), [card('sd/u2/c:one', 2, 30), card('sd/u2/c:old', 2, 30)]);
    expect(out[1].cards).toEqual({ mature: 1, started: 1, total: 1 });
  });
});
