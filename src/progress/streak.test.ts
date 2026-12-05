import { describe, expect, it } from 'vitest';
import { addDays, computeStreak } from './streak';

const TODAY = '2026-12-20';
/** Goal days given as offsets from today (0 = today, 1 = yesterday, …). */
const met = (...ago: number[]) => ago.map((n) => ({ day: addDays(TODAY, -n), goal_met: true }));
const range = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => from - i);

describe('addDays', () => {
  it('crosses months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('computeStreak', () => {
  it('is zero with no history', () => {
    expect(computeStreak([], TODAY)).toMatchObject({ current: 0, freezes: 0, todayMet: false, best: 0 });
  });

  it('counts consecutive goal days, today included once met', () => {
    expect(computeStreak(met(0, 1, 2), TODAY)).toMatchObject({ current: 3, todayMet: true });
  });

  it("doesn't break before today's goal is met", () => {
    expect(computeStreak(met(1, 2, 3), TODAY)).toMatchObject({ current: 3, todayMet: false });
  });

  it('ignores days with activity that missed the goal', () => {
    const rows = [...met(1, 3), { day: addDays(TODAY, -2), goal_met: false }];
    expect(computeStreak(rows, TODAY).current).toBe(1);
  });

  it('breaks on a missed day with no freeze', () => {
    expect(computeStreak(met(1, 2, 4, 5, 6), TODAY)).toMatchObject({ current: 2, best: 3 });
  });

  it('earns a freeze every 7 days, up to 2', () => {
    expect(computeStreak(met(...range(6, 0)), TODAY)).toMatchObject({ current: 7, freezes: 1 });
    expect(computeStreak(met(...range(13, 0)), TODAY).freezes).toBe(2);
    expect(computeStreak(met(...range(29, 0)), TODAY)).toMatchObject({ current: 30, freezes: 2 });
  });

  it('spends a freeze on a missed day: the streak survives but does not grow', () => {
    // 7 days (earns one), a miss, then 2 more days.
    const s = computeStreak(met(...range(10, 4), 2, 1), TODAY);
    expect(s).toMatchObject({ current: 9, freezes: 0 });
    expect(s.history.find((d) => d.day === addDays(TODAY, -3))?.status).toBe('frozen');
  });

  it('breaks when the misses outnumber the freezes', () => {
    // 7 days (one freeze), then two misses in a row.
    expect(computeStreak(met(...range(10, 4), 1), TODAY)).toMatchObject({ current: 1, freezes: 0, best: 7 });
  });

  it('keeps banked freezes when there is no streak to protect', () => {
    // 7 days, a miss (spends the freeze), a miss (breaks), then nothing more is lost.
    expect(computeStreak(met(...range(20, 14)), TODAY)).toMatchObject({ current: 0, freezes: 0 });
  });

  it('reports the last days, oldest first, ending today', () => {
    const { history } = computeStreak(met(1, 2), TODAY, 4);
    expect(history).toEqual([
      { day: addDays(TODAY, -3), status: 'none' },
      { day: addDays(TODAY, -2), status: 'met' },
      { day: addDays(TODAY, -1), status: 'met' },
      { day: TODAY, status: 'today' },
    ]);
  });

  it('reports misses only after the first goal day', () => {
    const { history } = computeStreak(met(3), TODAY, 5);
    expect(history.map((d) => d.status)).toEqual(['none', 'met', 'missed', 'missed', 'today']);
  });

  it('ignores days after today (another device ahead of this time zone)', () => {
    expect(computeStreak([...met(0), { day: addDays(TODAY, 1), goal_met: true }], TODAY).current).toBe(1);
  });
});
