import { describe, expect, it } from 'vitest';
import { addDays, countByMaturity, dueForecast, lastDays, maturityOf, retention, reviewsPerDay } from './stats';
import { Rating, State } from './scheduler';

const now = new Date('2026-03-10T09:00:00Z');

describe('addDays / lastDays', () => {
  it('steps calendar days across month and year ends', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('lists the last days ending today in the time zone', () => {
    expect(lastDays(now, 'UTC', 3)).toEqual(['2026-03-08', '2026-03-09', '2026-03-10']);
    // 09:00 UTC is already 19:30 on the 10th in Adelaide; 23:00 UTC is the 11th there.
    expect(lastDays(new Date('2026-03-10T23:00:00Z'), 'Australia/Adelaide', 1)).toEqual(['2026-03-11']);
  });
});

describe('reviewsPerDay', () => {
  it('counts reviews by day and rating, ignoring days outside the window', () => {
    const logs = [
      { review: '2026-03-10T08:00:00Z', rating: Rating.Good },
      { review: '2026-03-10T07:00:00Z', rating: Rating.Again },
      { review: '2026-03-09T07:00:00Z', rating: Rating.Easy },
      { review: '2026-01-01T07:00:00Z', rating: Rating.Easy },
    ];
    expect(reviewsPerDay(logs, now, 'UTC', 2)).toEqual([
      { day: '2026-03-09', counts: [0, 0, 0, 1] },
      { day: '2026-03-10', counts: [1, 0, 1, 0] },
    ]);
  });
});

describe('retention', () => {
  it('counts only graduated cards, split by interval', () => {
    const log = (rating: number, state: State, scheduled_days: number, review = '2026-03-09T00:00:00Z') => ({
      rating,
      state,
      scheduled_days,
      review,
    });
    const r = retention(
      [
        log(Rating.Good, State.Review, 3),
        log(Rating.Again, State.Review, 3),
        log(Rating.Hard, State.Review, 30),
        log(Rating.Again, State.Learning, 0),
        log(Rating.Good, State.Review, 30, '2026-01-01T00:00:00Z'),
      ],
      new Date('2026-03-01T00:00:00Z'),
    );
    expect(r).toEqual({
      young: { reviews: 2, passed: 1 },
      mature: { reviews: 1, passed: 1 },
      all: { reviews: 3, passed: 2 },
    });
  });
});

describe('dueForecast', () => {
  it('puts overdue cards on today and skips new cards', () => {
    const rows = [
      { due: '2026-03-01T00:00:00Z', state: State.Review },
      { due: '2026-03-10T20:00:00Z', state: State.Learning },
      { due: '2026-03-12T00:00:00Z', state: State.Review },
      { due: '2026-03-10T00:00:00Z', state: State.New },
      { due: '2026-06-01T00:00:00Z', state: State.Review },
    ];
    expect(dueForecast(rows, now, 'UTC', 3)).toEqual([
      { day: '2026-03-10', due: 2 },
      { day: '2026-03-11', due: 0 },
      { day: '2026-03-12', due: 1 },
    ]);
  });
});

describe('maturity', () => {
  it('classifies cards', () => {
    expect(maturityOf({ state: State.New, scheduled_days: 0 })).toBe('new');
    expect(maturityOf({ state: State.Relearning, scheduled_days: 40 })).toBe('learning');
    expect(maturityOf({ state: State.Review, scheduled_days: 20 })).toBe('young');
    expect(maturityOf({ state: State.Review, scheduled_days: 21 })).toBe('mature');
  });

  it('counts per group and in total', () => {
    const rows = [
      { g: 'a', state: State.New, scheduled_days: 0 },
      { g: 'a', state: State.Review, scheduled_days: 30 },
      { g: 'b', state: State.Review, scheduled_days: 2 },
    ];
    const { total, groups } = countByMaturity(rows, (r) => r.g);
    expect(total).toEqual({ new: 1, learning: 0, young: 1, mature: 1 });
    expect(groups.get('a')).toEqual({ new: 1, learning: 0, young: 0, mature: 1 });
  });
});
