import { describe, expect, it } from 'vitest';
import { mergeIncoming, rowKey, sumDailyStats } from './merge';
import { at, card, day, review, submission } from './testRows';

describe('rowKey', () => {
  it('joins composite keys', () => {
    expect(rowKey('submissions', submission('two-sum', at(0)))).toBe('two-sum|cpp');
    expect(rowKey('card_states', card('c1', at(0)))).toBe('c1');
  });
});

describe('mergeIncoming', () => {
  it('keeps the newer row and adds new ones', () => {
    const incoming = [card('old', at(1)), card('new', at(5)), card('fresh', at(1))];
    const existing = [card('old', at(3)), card('new', at(2))];
    expect(mergeIncoming('card_states', incoming, existing).map((r) => r.card_id)).toEqual(['new', 'fresh']);
  });

  it('keeps the existing row on a tie', () => {
    expect(mergeIncoming('card_states', [card('a', at(1), 9)], [card('a', at(1), 1)])).toEqual([]);
  });

  it('compares instants, not strings (Postgres writes +00:00, browsers write Z)', () => {
    const pg = { ...card('a', at(1)), updated_at: '2026-12-04T00:01:00+00:00' };
    expect(mergeIncoming('card_states', [card('a', at(2))], [pg])).toHaveLength(1);
    expect(mergeIncoming('card_states', [card('a', at(0))], [pg])).toHaveLength(0);
  });

  it('sums daily stats for the same day', () => {
    const out = mergeIncoming('daily_stats', [day('2026-12-04', 10, 2, at(1))], [day('2026-12-04', 5, 3, at(9))]);
    expect(out).toEqual([{ ...day('2026-12-04', 15, 5, at(9)), seconds: 120 }]);
  });

  it('skips review log entries that already exist', () => {
    const out = mergeIncoming('review_log', [review('r1', 'c'), review('r2', 'c')], [review('r1', 'c')]);
    expect(out.map((r) => r.id)).toEqual(['r2']);
  });
});

describe('sumDailyStats', () => {
  it('keeps the later updated_at', () => {
    expect(sumDailyStats(day('d', 1, 1, at(5)), day('d', 1, 1, at(2))).updated_at).toBe(at(5));
  });
});
