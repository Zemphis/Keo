import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { at, card, day, lesson, review } from '../db/testRows';
import { GUEST } from '../db/types';
import { BackupError, backupFileName, buildBackup, importBackup, parseBackup } from './backup';

const USER = 'user-1';
let db: KeoDb;
let n = 0;
beforeEach(async () => {
  db = new KeoDb(`backup-${++n}`);
  await db.open();
});
afterEach(() => db.delete());

async function seed(owner: string) {
  await db.card_states.put({ ...card('l:a', at(5)), owner });
  await db.lesson_progress.put({ ...lesson('l', at(5)), owner });
  await db.review_log.put({ ...review(crypto.randomUUID(), 'l:a'), owner });
  await db.daily_stats.put({ ...day('2026-12-04', 12, 3, at(5)), goal_met: false, owner });
}

describe('backups', () => {
  it("export only the owner's rows, without the owner", async () => {
    await seed(USER);
    await db.card_states.put({ ...card('other', at(1)), owner: GUEST });
    const b = await buildBackup(db, USER, '1.2.3', new Date('2026-12-06T00:00:00Z'));
    expect(b).toMatchObject({ schemaVersion: 1, exportedAt: '2026-12-06T00:00:00.000Z', appVersion: '1.2.3' });
    expect(b.data.card_states.map((r) => r.card_id)).toEqual(['l:a']);
    expect(b.data.card_states[0]).not.toHaveProperty('owner');
  });

  it('round-trip into a fresh device, and a second import changes nothing', async () => {
    await seed(USER);
    const text = JSON.stringify(await buildBackup(db, USER, 'x'));
    await db.delete();
    db = new KeoDb(`backup-${++n}`);
    await db.open();

    const first = await importBackup(db, USER, parseBackup(text));
    expect(first).toEqual({ card_states: 1, lesson_progress: 1, submissions: 0, review_log: 1, daily_stats: 1 });
    expect(await db.daily_stats.get([USER, '2026-12-04'])).toMatchObject({ xp: 12, reviews: 3 });
    // Queued for sync: rows, plus the day as a 'max' increment.
    const outbox = await db.outbox.toArray();
    expect(outbox.filter((e) => e.kind === 'row')).toHaveLength(3);
    expect(outbox.find((e) => e.kind === 'delta')).toMatchObject({ mode: 'max', key: '2026-12-04' });

    const again = await importBackup(db, USER, parseBackup(text));
    expect(Object.values(again).every((v) => v === 0)).toBe(true);
  });

  it('keep newer local rows and the larger daily counters', async () => {
    await db.card_states.put({ ...card('l:a', at(9), 7), owner: USER });
    await db.daily_stats.put({ ...day('2026-12-04', 30, 1, at(9)), goal_met: true, owner: USER });
    const backup = parseBackup(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: at(0),
        appVersion: 'x',
        data: { card_states: [card('l:a', at(1), 1)], daily_stats: [day('2026-12-04', 10, 5, at(1))] },
      }),
    );
    await importBackup(db, USER, backup);
    expect(await db.card_states.get([USER, 'l:a'])).toMatchObject({ reps: 7 });
    expect(await db.daily_stats.get([USER, '2026-12-04'])).toMatchObject({ xp: 30, reviews: 5, goal_met: true });
  });

  it('give a guest no outbox entries', async () => {
    await seed(USER);
    const backup = await buildBackup(db, USER, 'x');
    await importBackup(db, GUEST, backup);
    expect(await db.outbox.where('owner').equals(GUEST).count()).toBe(0);
    expect(await db.card_states.where('owner').equals(GUEST).count()).toBe(1);
  });

  it('reject files that are not backups, with a reason', () => {
    expect(() => parseBackup('nope')).toThrow(BackupError);
    expect(() => parseBackup('{"schemaVersion":9}')).toThrow(/newer version/);
    expect(() =>
      parseBackup(
        JSON.stringify({ schemaVersion: 1, exportedAt: at(0), appVersion: 'x', data: { card_states: [{}] } }),
      ),
    ).toThrow(/data\.card_states\.0/);
  });

  it('are named by local date', () => {
    expect(backupFileName(new Date(2026, 0, 5, 12))).toBe('keo-progress-2026-01-05.json');
  });
});
