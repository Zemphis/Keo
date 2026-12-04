import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { GUEST } from '../db/types';
import { completeLessons } from '../progress/lessonProgress';
import { recentLogs } from './hooks';
import { CardNotScheduled, MAX_REVIEW_SECONDS, recordReview, REVIEW_XP } from './review';
import { createScheduler, Rating, State, type Grade } from './scheduler';

let db: KeoDb;
let n = 0;
beforeEach(async () => {
  db = new KeoDb(`review-${++n}`);
  await db.open();
});
afterEach(async () => {
  await db.delete();
});

const scheduler = createScheduler({ fuzz: false });
const now = new Date('2026-12-04T23:30:00Z');
const timeZone = 'Australia/Adelaide'; // 10:00 on 2026-12-05 there
const lesson = { id: 'a', version: 1, cards: [{ id: 'a:one', version: 3 }] };

async function setup() {
  await completeLessons(db, GUEST, [{ lesson, xp: 10 }], { now, timeZone });
}

describe('recordReview', () => {
  it('reschedules the card, logs the review and counts it for the day', async () => {
    await setup();
    const at = new Date(now.getTime() + 60_000);
    const r = await recordReview(db, GUEST, {
      cardId: 'a:one',
      grade: Rating.Good,
      now: at,
      timeZone,
      durationMs: 8_400,
      scheduler,
      id: 'log-1',
    });

    const card = await db.card_states.get([GUEST, 'a:one']);
    expect(card).toMatchObject({ state: State.Learning, reps: 1, card_version: 3, owner: GUEST });
    expect(new Date(card!.due).getTime()).toBeGreaterThan(at.getTime());
    expect(card).toEqual({ ...r.row, owner: GUEST });

    expect(await db.review_log.get('log-1')).toMatchObject({
      card_id: 'a:one',
      rating: Rating.Good,
      state: State.New, // the state before this review
      duration_ms: 8_400,
      review: at.toISOString(),
      owner: GUEST,
    });

    expect(await db.daily_stats.get([GUEST, '2026-12-05'])).toMatchObject({
      xp: 10 + REVIEW_XP,
      reviews: 1,
      new_cards: 1,
      lessons_completed: 1,
      seconds: 8,
    });
  });

  it('gives no XP for Again, counts a card as new only once, and caps the time', async () => {
    await setup();
    const base = { cardId: 'a:one', timeZone, scheduler };
    await recordReview(db, GUEST, { ...base, grade: Rating.Again, now, durationMs: 5 * 60_000 });
    await recordReview(db, GUEST, {
      ...base,
      grade: Rating.Good,
      now: new Date(now.getTime() + 120_000),
      durationMs: null,
    });
    expect(await db.daily_stats.get([GUEST, '2026-12-05'])).toMatchObject({
      xp: 10 + REVIEW_XP,
      reviews: 2,
      new_cards: 1,
      seconds: MAX_REVIEW_SECONDS,
    });
    expect(await db.review_log.where('[owner+card_id]').equals([GUEST, 'a:one']).count()).toBe(2);
  });

  it('refuses a card that is not scheduled', async () => {
    await expect(
      recordReview(db, GUEST, { cardId: 'x:y', grade: Rating.Good, now, timeZone, durationMs: 1, scheduler }),
    ).rejects.toBeInstanceOf(CardNotScheduled);
  });
});

describe('recentLogs', () => {
  it('returns the owner’s reviews from the last two days', async () => {
    await setup();
    const base = { cardId: 'a:one', grade: Rating.Good as Grade, timeZone, durationMs: 1, scheduler };
    await recordReview(db, GUEST, { ...base, now: new Date(now.getTime() - 3 * 86_400_000), id: 'old' });
    await recordReview(db, GUEST, { ...base, now, id: 'new' });
    await db.review_log.put({ ...(await db.review_log.get('new'))!, id: 'other', owner: 'someone' });
    const rows = await recentLogs(db, GUEST, now);
    expect(rows.map((r) => r.id)).toEqual(['new']);
  });
});
