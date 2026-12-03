import { describe, expect, it } from 'vitest';
import { createScheduler, formatInterval, Rating, State } from './scheduler';

const DAY = 24 * 60 * 60 * 1000;
const t0 = new Date('2026-01-01T09:00:00Z');

describe('scheduler', () => {
  const s = createScheduler({ fuzz: false });

  it('starts new cards as New and due now', () => {
    const card = s.newCard(t0);
    expect(card.state).toBe(State.New);
    expect(card.due.getTime()).toBe(t0.getTime());
  });

  it('orders the next due date by grade: Again < Hard < Good < Easy', () => {
    const p = s.preview(s.newCard(t0), t0);
    const due = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy].map((g) => p[g as 1 | 2 | 3 | 4].getTime());
    expect(due).toEqual([...due].sort((a, b) => a - b));
    expect(due[0]).toBeLessThan(due[3]);
  });

  it('grows intervals when a card keeps being answered Good', () => {
    let card = s.newCard(t0);
    let now = t0;
    const gaps: number[] = [];
    for (let i = 0; i < 6; i++) {
      card = s.review(card, Rating.Good, now).card;
      gaps.push(card.due.getTime() - now.getTime());
      now = card.due;
    }
    expect(card.state).toBe(State.Review);
    // Once in review, each gap is longer than the one before.
    const reviewGaps = gaps.slice(-3);
    expect(reviewGaps[1]).toBeGreaterThan(reviewGaps[0]);
    expect(reviewGaps[2]).toBeGreaterThan(reviewGaps[1]);
    expect(reviewGaps[2]).toBeGreaterThan(7 * DAY);
  });

  it('sends a forgotten review card back to relearning with a short interval', () => {
    let card = s.newCard(t0);
    let now = t0;
    for (let i = 0; i < 5; i++) {
      card = s.review(card, Rating.Good, now).card;
      now = card.due;
    }
    const before = card.stability;
    const { card: lapsed, log } = s.review(card, Rating.Again, now);
    expect(lapsed.state).toBe(State.Relearning);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.stability).toBeLessThan(before);
    expect(lapsed.due.getTime() - now.getTime()).toBeLessThan(DAY);
    expect(log.rating).toBe(Rating.Again);
  });

  it('respects the maximum interval', () => {
    const capped = createScheduler({ fuzz: false, maximumIntervalDays: 30 });
    let card = capped.newCard(t0);
    let now = t0;
    for (let i = 0; i < 12; i++) {
      card = capped.review(card, Rating.Easy, now).card;
      expect(card.due.getTime() - now.getTime()).toBeLessThanOrEqual(30 * DAY);
      now = card.due;
    }
  });
});

describe('formatInterval', () => {
  it.each([
    [0, '0m'],
    [10 * 60_000, '10m'],
    [3 * 3_600_000, '3h'],
    [4 * DAY, '4d'],
    [65 * DAY, '2mo'],
    [400 * DAY, '1.1y'],
  ])('formats %i ms as %s', (ms, label) => {
    expect(formatInterval(t0, new Date(t0.getTime() + ms))).toBe(label);
  });
});
