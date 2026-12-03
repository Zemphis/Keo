import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasGuestData, uploadGuestProgress, type RemoteStore } from './guestUpload';
import { KeoDb } from './localDb';
import { rowKey } from './merge';
import { at, card, day, lesson, review, submission } from './testRows';
import { GUEST, ROW_KEY, TABLE_NAMES, type TableName, type TableRows } from './types';

const USER = 'user-1';

/** In-memory stand-in for the account's Supabase rows, with the same upsert semantics. */
class FakeRemote implements RemoteStore {
  rows: { [T in TableName]: Map<string, TableRows[T]> } = {
    card_states: new Map(),
    lesson_progress: new Map(),
    submissions: new Map(),
    review_log: new Map(),
    daily_stats: new Map(),
  };
  failOn: TableName | null = null;
  writes: TableName[] = [];

  seed<T extends TableName>(table: T, rows: TableRows[T][]) {
    for (const r of rows) (this.rows[table] as Map<string, TableRows[T]>).set(rowKey(table, r), r);
  }
  all<T extends TableName>(table: T): TableRows[T][] {
    return [...(this.rows[table] as Map<string, TableRows[T]>).values()];
  }
  async fetch<T extends TableName>(table: T, ids: string[]) {
    const col = ROW_KEY[table][0] as string;
    return this.all(table).filter((r) => ids.includes(String((r as unknown as Record<string, unknown>)[col])));
  }
  async upsert<T extends TableName>(table: T, rows: TableRows[T][]) {
    if (this.failOn === table) throw new Error(`${table}: network down`);
    this.writes.push(table);
    const map = this.rows[table] as Map<string, TableRows[T]>;
    for (const r of rows) if (table !== 'review_log' || !map.has(rowKey(table, r))) map.set(rowKey(table, r), r);
  }
}

let db: KeoDb;
let n = 0;

beforeEach(async () => {
  db = new KeoDb(`test-${++n}`);
  await db.open();
});
afterEach(async () => {
  await db.delete();
});

const asGuest = <T extends object>(rows: T[]) => rows.map((r) => ({ ...r, owner: GUEST }));
const asUser = <T extends object>(rows: T[]) => rows.map((r) => ({ ...r, owner: USER }));

async function seedGuest() {
  await db.card_states.bulkPut(asGuest([card('c-old', at(1), 1), card('c-new', at(5), 5), card('c-only', at(1))]));
  await db.lesson_progress.bulkPut(asGuest([lesson('big-o', at(2))]));
  await db.submissions.bulkPut(asGuest([submission('two-sum', at(3))]));
  await db.review_log.bulkPut(asGuest([review('r-dup', 'c-new'), review('r-guest', 'c-new')]));
  await db.daily_stats.bulkPut(asGuest([day('2026-12-04', 10, 2, at(4))]));
}

describe('hasGuestData', () => {
  it('is false on a fresh device and true once a guest has progress', async () => {
    expect(await hasGuestData(db)).toBe(false);
    await db.lesson_progress.put({ ...lesson('big-o', at(0)), owner: GUEST });
    expect(await hasGuestData(db)).toBe(true);
  });

  it('ignores rows that already belong to an account', async () => {
    await db.lesson_progress.put({ ...lesson('big-o', at(0)), owner: USER });
    expect(await hasGuestData(db)).toBe(false);
  });
});

describe('uploadGuestProgress', () => {
  it('merges guest rows into the account and hands them over on this device', async () => {
    await seedGuest();
    const remote = new FakeRemote();
    // The account already has some progress from another device.
    remote.seed('card_states', [card('c-old', at(3), 3), card('c-new', at(2), 2)]);
    remote.seed('review_log', [review('r-dup', 'c-new')]);
    remote.seed('daily_stats', [day('2026-12-04', 5, 1, at(1))]);

    const summary = await uploadGuestProgress(db, remote, USER);
    expect(summary).toEqual({ card_states: 3, lesson_progress: 1, submissions: 1, review_log: 2, daily_stats: 1 });

    // Newer wins per card; the account's newer c-old survives.
    const reps = Object.fromEntries(remote.all('card_states').map((c) => [c.card_id, c.reps]));
    expect(reps).toEqual({ 'c-old': 3, 'c-new': 5, 'c-only': 1 });
    expect(remote.all('lesson_progress').map((l) => l.lesson_id)).toEqual(['big-o']);
    expect(
      remote
        .all('review_log')
        .map((r) => r.id)
        .sort(),
    ).toEqual(['r-dup', 'r-guest']);
    // Same day from both sources: counters add up.
    expect(remote.all('daily_stats')).toMatchObject([{ day: '2026-12-04', xp: 15, reviews: 3 }]);

    // Locally, nothing is left under 'guest' and the user owns the rows.
    expect(await hasGuestData(db)).toBe(false);
    for (const table of TABLE_NAMES)
      expect(await db.table(table).where('owner').equals(USER).count()).toBeGreaterThan(0);
  });

  it('merges with rows the user already has on this device', async () => {
    await db.card_states.bulkPut([...asGuest([card('c', at(1), 1)]), ...asUser([card('c', at(9), 9)])]);
    await db.daily_stats.bulkPut([
      ...asGuest([day('2026-12-04', 10, 1, at(1))]),
      ...asUser([day('2026-12-04', 4, 1, at(2))]),
    ]);
    await uploadGuestProgress(db, new FakeRemote(), USER);
    expect(await db.card_states.get([USER, 'c'])).toMatchObject({ reps: 9 });
    expect(await db.daily_stats.get([USER, '2026-12-04'])).toMatchObject({ xp: 14, reviews: 2 });
    expect(await db.card_states.count()).toBe(1);
  });

  it('leaves what failed for the next sign-in, without double-counting what got through', async () => {
    await seedGuest();
    const remote = new FakeRemote();
    remote.seed('daily_stats', [day('2026-12-04', 5, 1, at(1))]);
    remote.failOn = 'review_log';

    await expect(uploadGuestProgress(db, remote, USER)).rejects.toThrow(/network down/);
    // Tables before review_log were handed over; review_log and daily_stats are still the guest's.
    expect(await db.card_states.where('owner').equals(GUEST).count()).toBe(0);
    expect(await db.review_log.where('owner').equals(GUEST).count()).toBe(2);
    expect(await db.daily_stats.where('owner').equals(GUEST).count()).toBe(1);

    remote.failOn = null;
    remote.writes = [];
    await uploadGuestProgress(db, remote, USER);
    expect(remote.writes).toEqual(['review_log', 'daily_stats']);
    expect(remote.all('daily_stats')).toMatchObject([{ xp: 15, reviews: 3 }]);
    expect(await hasGuestData(db)).toBe(false);

    // A third run (e.g. another sign-in) has nothing to do.
    remote.writes = [];
    await uploadGuestProgress(db, remote, USER);
    expect(remote.writes).toEqual([]);
    expect(remote.all('daily_stats')).toMatchObject([{ xp: 15 }]);
  });
});
