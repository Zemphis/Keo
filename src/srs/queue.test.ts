import { describe, expect, it } from 'vitest';
import type { CardStateRow } from '../db/types';
import { countToday, dueCount, interleave, LEARN_AHEAD_MS, lessonIdOf, planReviews, type QueueContext } from './queue';
import { Rating, State } from './scheduler';

const now = new Date('2026-03-10T09:00:00Z');
const MIN = 60_000;
const DAY = 86_400_000;

function row(card_id: string, state: State, dueOffsetMs: number): CardStateRow {
  return {
    card_id,
    card_version: 1,
    due: new Date(now.getTime() + dueOffsetMs).toISOString(),
    stability: 1,
    difficulty: 5,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: state === State.New ? 0 : 1,
    lapses: 0,
    state,
    last_review: null,
    updated_at: now.toISOString(),
  };
}

const ctx = (over: Partial<QueueContext> = {}): QueueContext => ({
  now,
  timeZone: 'UTC',
  limits: { newPerDay: 20, reviewsPerDay: 200 },
  today: { newDone: 0, reviewsDone: 0 },
  ...over,
});

const ids = (rows: CardStateRow[]) => rows.map((r) => r.card_id);

describe('planReviews', () => {
  it('has nothing to do with no cards', () => {
    const plan = planReviews([], ctx());
    expect(plan.next).toBeNull();
    expect(plan.waitUntil).toBeNull();
    expect(dueCount(plan)).toBe(0);
  });

  it('counts review cards due any time today, but not tomorrow', () => {
    const rows = [
      row('a:overdue', State.Review, -3 * DAY),
      row('a:later-today', State.Review, 10 * 3_600_000), // 19:00 UTC
      row('a:tomorrow', State.Review, DAY),
    ];
    const plan = planReviews(rows, ctx());
    expect(ids(plan.reviews).sort()).toEqual(['a:later-today', 'a:overdue']);
  });

  it('uses the time zone for "today"', () => {
    // 09:00 UTC is 19:30 in Adelaide; a card due at 16:00 UTC is already the next day there.
    const rows = [row('a:x', State.Review, 7 * 3_600_000)];
    expect(planReviews(rows, ctx({ timeZone: 'UTC' })).reviews).toHaveLength(1);
    expect(planReviews(rows, ctx({ timeZone: 'Australia/Adelaide' })).reviews).toHaveLength(0);
  });

  it('applies the daily limits, minus what was done today, most overdue reviews first', () => {
    const rows = [
      ...[1, 2, 3, 4].map((i) => row(`r:${i}`, State.Review, -i * DAY)),
      ...[1, 2, 3].map((i) => row(`n:${i}`, State.New, -i * MIN)),
    ];
    const plan = planReviews(
      rows,
      ctx({ limits: { newPerDay: 2, reviewsPerDay: 3 }, today: { newDone: 1, reviewsDone: 1 } }),
    );
    expect(ids(plan.reviews).sort()).toEqual(['r:3', 'r:4']);
    expect(ids(plan.news)).toEqual(['n:3']);
  });

  it('never goes below zero when today is already past the limit', () => {
    const rows = [row('r:1', State.Review, -DAY), row('n:1', State.New, 0)];
    const plan = planReviews(
      rows,
      ctx({ limits: { newPerDay: 1, reviewsPerDay: 1 }, today: { newDone: 5, reviewsDone: 5 } }),
    );
    expect(dueCount(plan)).toBe(0);
    expect(plan.next).toBeNull();
  });

  it('shows a learning card that is due before anything else', () => {
    const rows = [row('r:1', State.Review, -DAY), row('n:1', State.New, 0), row('l:1', State.Learning, -MIN)];
    expect(planReviews(rows, ctx()).next?.card_id).toBe('l:1');
  });

  it('keeps a learning card due later waiting while other cards remain', () => {
    const rows = [row('r:1', State.Review, -DAY), row('l:1', State.Relearning, 5 * MIN)];
    const plan = planReviews(rows, ctx());
    expect(plan.next?.card_id).toBe('r:1');
    expect(plan.learning).toHaveLength(1);
  });

  it('shows a learning card early when it is the only one left and due within the learn-ahead window', () => {
    const plan = planReviews([row('l:1', State.Learning, LEARN_AHEAD_MS - MIN)], ctx());
    expect(plan.next?.card_id).toBe('l:1');
  });

  it('waits for a learning card due beyond the learn-ahead window', () => {
    const plan = planReviews([row('l:1', State.Learning, LEARN_AHEAD_MS + 5 * MIN)], ctx());
    expect(plan.next).toBeNull();
    expect(plan.waitUntil?.getTime()).toBe(now.getTime() + LEARN_AHEAD_MS + 5 * MIN);
  });

  it('leaves out excluded cards', () => {
    const plan = planReviews([row('r:1', State.Review, -DAY)], ctx({ exclude: new Set(['r:1']) }));
    expect(dueCount(plan)).toBe(0);
  });

  it('mixes new cards between reviews, in the same order all day', () => {
    const rows = [
      ...[1, 2, 3, 4, 5, 6].map((i) => row(`r${i}:x`, State.Review, -i * MIN)),
      row('n1:x', State.New, 0),
      row('n2:x', State.New, MIN),
    ];
    // Review the cards one by one, the way a session recomputes the plan after each.
    const order: string[] = [];
    let left = rows;
    const today = { newDone: 0, reviewsDone: 0 };
    for (let i = 0; i < rows.length; i++) {
      const next = planReviews(left, ctx({ today: { ...today } })).next!;
      order.push(next.card_id);
      if (next.state === State.New) today.newDone++;
      else today.reviewsDone++;
      left = left.filter((r) => r !== next);
    }
    const newAt = order.flatMap((id, i) => (id.startsWith('n') ? [i] : []));
    expect(newAt[0]).toBeGreaterThan(0);
    expect(newAt[1]).toBeLessThan(order.length - 1);
    // The same input gives the same first card.
    expect(planReviews(rows, ctx()).next?.card_id).toBe(order[0]);
  });
});

describe('interleave', () => {
  it('spreads the second list evenly through the first', () => {
    expect(interleave(['a', 'b', 'c', 'd'], ['X', 'Y'])).toEqual(['a', 'X', 'b', 'c', 'Y', 'd']);
    expect(interleave([], ['X'])).toEqual(['X']);
    // Two of four a's and none of the b's done: a b is due next.
    expect(interleave(['c', 'd'], ['X', 'Y'], 2, 0)).toEqual(['X', 'c', 'Y', 'd']);
    expect(interleave(['a'], [])).toEqual(['a']);
  });
});

describe('countToday', () => {
  const log = (card_id: string, state: State, review: string) => ({ card_id, state, review, rating: Rating.Good });

  it('counts distinct new cards and Review-state reviews on today only', () => {
    const today = '2026-03-10T08:00:00Z';
    const counts = countToday(
      [
        log('a', State.New, today),
        log('a', State.Learning, today),
        log('a', State.Learning, today),
        log('b', State.New, today),
        log('c', State.Review, today),
        log('d', State.Relearning, today),
        log('e', State.Review, '2026-03-09T08:00:00Z'),
      ],
      now,
      'UTC',
    );
    expect(counts).toEqual({ newDone: 2, reviewsDone: 1 });
  });
});

describe('lessonIdOf', () => {
  it('takes the part before the colon', () => {
    expect(lessonIdOf('hash-maps:costs')).toBe('hash-maps');
  });
});
