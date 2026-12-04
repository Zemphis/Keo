import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { GUEST } from '../db/types';
import { State } from '../srs/scheduler';
import { localDay } from './day';
import { completeLessons, getLessonProgress, saveLessonStep, type LessonRef } from './lessonProgress';

let db: KeoDb;
let n = 0;
beforeEach(async () => {
  db = new KeoDb(`progress-${++n}`);
  await db.open();
});
afterEach(async () => {
  await db.delete();
});

const lesson = (id: string, cards = 2): LessonRef => ({
  id,
  version: 1,
  cards: Array.from({ length: cards }, (_, i) => ({ id: `${id}:c${i}`, version: 1 })),
});
const clock = { now: new Date('2026-12-04T23:30:00Z'), timeZone: 'Australia/Adelaide' };

describe('saveLessonStep', () => {
  it('starts a lesson and updates its step', async () => {
    await saveLessonStep(db, GUEST, lesson('a'), 'learn');
    expect(await getLessonProgress(db, GUEST, 'a')).toMatchObject({ status: 'in_progress', step: 'learn', xp: 0 });
    await saveLessonStep(db, GUEST, lesson('a'), 'drill:2:1:');
    expect(await getLessonProgress(db, GUEST, 'a')).toMatchObject({ step: 'drill:2:1:' });
  });

  it('leaves a completed lesson alone', async () => {
    await completeLessons(db, GUEST, [{ lesson: lesson('a'), xp: 10 }], clock);
    await saveLessonStep(db, GUEST, lesson('a'), 'learn');
    expect(await getLessonProgress(db, GUEST, 'a')).toMatchObject({ status: 'completed', step: null });
  });
});

describe('completeLessons', () => {
  it('adds the cards as new, records XP on the local day, and only counts once', async () => {
    const [first] = await completeLessons(db, GUEST, [{ lesson: lesson('a'), xp: 15 }], clock);
    expect(first).toEqual({ firstTime: true, xp: 15, newCards: 2 });
    const cards = await db.card_states.where('owner').equals(GUEST).toArray();
    expect(cards.map((c) => c.card_id).sort()).toEqual(['a:c0', 'a:c1']);
    expect(cards[0]).toMatchObject({ state: State.New, reps: 0, due: clock.now.toISOString() });

    // 23:30 UTC on the 4th is the morning of the 5th in Adelaide.
    expect(localDay(clock.now, clock.timeZone)).toBe('2026-12-05');
    expect(await db.daily_stats.get([GUEST, '2026-12-05'])).toMatchObject({ xp: 15, lessons_completed: 1 });

    const [again] = await completeLessons(db, GUEST, [{ lesson: lesson('a'), xp: 15 }], clock);
    expect(again).toEqual({ firstTime: false, xp: 0, newCards: 0 });
    expect(await db.daily_stats.get([GUEST, '2026-12-05'])).toMatchObject({ xp: 15, lessons_completed: 1 });
  });

  it('keeps the schedule of cards that are already in the queue', async () => {
    await db.card_states.put({
      owner: GUEST,
      card_id: 'a:c0',
      card_version: 1,
      due: '2027-01-01T00:00:00.000Z',
      stability: 5,
      difficulty: 5,
      elapsed_days: 0,
      scheduled_days: 20,
      learning_steps: 0,
      reps: 3,
      lapses: 0,
      state: State.Review,
      last_review: null,
      updated_at: '2026-12-01T00:00:00.000Z',
    });
    const [r] = await completeLessons(db, GUEST, [{ lesson: lesson('a'), xp: 10 }], clock);
    expect(r.newCards).toBe(1);
    expect(await db.card_states.get([GUEST, 'a:c0'])).toMatchObject({ reps: 3, state: State.Review });
  });

  it('completes several lessons at once (unit test-out)', async () => {
    await completeLessons(db, GUEST, [{ lesson: lesson('b'), xp: 10 }], clock);
    const results = await completeLessons(
      db,
      GUEST,
      [
        { lesson: lesson('a'), xp: 5 },
        { lesson: lesson('b'), xp: 5 },
        { lesson: lesson('c', 1), xp: 5 },
      ],
      clock,
    );
    expect(results.map((r) => r.firstTime)).toEqual([true, false, true]);
    expect(await db.daily_stats.get([GUEST, '2026-12-05'])).toMatchObject({ xp: 20, lessons_completed: 3 });
    expect(await db.card_states.count()).toBe(5);
  });

  it('keeps owners apart', async () => {
    await completeLessons(db, 'user-1', [{ lesson: lesson('a'), xp: 10 }], clock);
    expect(await getLessonProgress(db, GUEST, 'a')).toBeUndefined();
    expect(await getLessonProgress(db, 'user-1', 'a')).toMatchObject({ status: 'completed' });
  });
});
