// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { GUEST } from '../db/types';
import { addToDailyStats } from './dailyStats';
import { rememberGoal } from './goal';

let db: KeoDb;
beforeEach(async () => {
  db = new KeoDb(`daily-${crypto.randomUUID()}`);
  await db.open();
  localStorage.clear();
});
afterEach(() => db.delete());

const add = (xp: number) =>
  db.transaction('rw', db.daily_stats, () =>
    addToDailyStats(db, GUEST, '2026-12-06', { xp }, new Date().toISOString()),
  );

describe('addToDailyStats', () => {
  it("marks the day met once XP reaches the owner's goal", async () => {
    rememberGoal(GUEST, 15);
    await add(10);
    expect(await db.daily_stats.get([GUEST, '2026-12-06'])).toMatchObject({ xp: 10, goal_met: false });
    await add(5);
    expect(await db.daily_stats.get([GUEST, '2026-12-06'])).toMatchObject({ xp: 15, goal_met: true });
  });

  it('keeps a met day met when the goal is raised later', async () => {
    rememberGoal(GUEST, 10);
    await add(10);
    rememberGoal(GUEST, 50);
    await add(1);
    expect(await db.daily_stats.get([GUEST, '2026-12-06'])).toMatchObject({ xp: 11, goal_met: true });
  });

  it('uses the default goal of 20 when none was saved', async () => {
    await add(19);
    expect((await db.daily_stats.get([GUEST, '2026-12-06']))?.goal_met).toBe(false);
    await add(1);
    expect((await db.daily_stats.get([GUEST, '2026-12-06']))?.goal_met).toBe(true);
  });
});
