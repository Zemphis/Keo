import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { KeoDb } from '../db/localDb';
import { incomingWins, rowKey } from '../db/merge';
import { at, card, day, lesson, submission } from '../db/testRows';
import { DAILY_COUNTERS, GUEST, ROW_KEY, type TableName, type TableRows } from '../db/types';
import { completeLessons, saveLessonStep } from '../progress/lessonProgress';
import { saveCode } from '../problem/submission';
import { recordReview, undoReview } from '../srs/review';
import { createScheduler, Rating, type Grade } from '../srs/scheduler';
import { pullChanges, pushOutbox, syncOnce, withPending, type Pulled, type SyncRemote } from './engine';
import { pendingCount, type DeltaEntry } from './outbox';

const USER = 'user-1';

// The server keeps the stored row only when the incoming one is strictly older (a tie overwrites).
const sameTime = (a: object, b: object) =>
  (a as { updated_at?: string }).updated_at === (b as { updated_at?: string }).updated_at;

/** An in-memory server with the sync migration's rules: synced_at stamps, newest wins, increments applied once. */
class FakeServer {
  tables = new Map<TableName, Map<string, Pulled<TableName>>>();
  applied = new Set<string>();
  clock = 0;
  failNext = false;

  private stamp() {
    return new Date(Date.UTC(2030, 0, 1) + ++this.clock).toISOString();
  }
  private t<T extends TableName>(table: T) {
    if (!this.tables.has(table)) this.tables.set(table, new Map());
    return this.tables.get(table)! as unknown as Map<string, Pulled<T>>;
  }
  all<T extends TableName>(table: T): Pulled<T>[] {
    return [...this.t(table).values()];
  }

  remote(): SyncRemote {
    return {
      upsert: async (table, rows) => {
        this.maybeFail();
        const t = this.t(table);
        for (const row of rows) {
          const key = rowKey(table, row);
          const cur = t.get(key);
          if (table === 'review_log' && cur) continue;
          if (cur && !incomingWins(table, row, cur) && !sameTime(row, cur)) continue;
          t.set(key, { ...row, synced_at: this.stamp() } as Pulled<typeof table>);
        }
      },
      applyDailyDeltas: async (deltas: DeltaEntry[]) => {
        this.maybeFail();
        const t = this.t('daily_stats');
        for (const d of deltas) {
          if (this.applied.has(d.id)) continue;
          this.applied.add(d.id);
          const cur = t.get(d.key) ?? { ...day(d.key, 0, 0, at(0)), seconds: 0 };
          const next = { ...cur };
          for (const c of DAILY_COUNTERS)
            next[c] = d.mode === 'max' ? Math.max(cur[c], d.counters[c]) : cur[c] + d.counters[c];
          next.goal_met = cur.goal_met || d.goal_met || (d.goal !== null && next.xp >= d.goal);
          t.set(d.key, { ...next, synced_at: this.stamp() });
        }
      },
      pullSince: async <T extends TableName>(table: T, since: string | null, limit: number) => {
        this.maybeFail();
        return this.all(table)
          .filter((r) => !since || r.synced_at > since)
          .sort((a, b) => a.synced_at.localeCompare(b.synced_at))
          .slice(0, limit) as Pulled<T>[];
      },
    };
  }

  private maybeFail() {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('network down');
    }
  }
}

let n = 0;
const dbs: KeoDb[] = [];
async function device() {
  const db = new KeoDb(`sync-${++n}`);
  await db.open();
  dbs.push(db);
  return db;
}
afterEach(async () => {
  await Promise.all(dbs.splice(0).map((d) => d.delete()));
});

let server: FakeServer;
beforeEach(() => {
  server = new FakeServer();
});

const scheduler = createScheduler({ fuzz: false });
const timeZone = 'UTC';
const now = new Date('2026-12-06T09:00:00Z');
const theLesson = { id: 'l1', version: 1, cards: [{ id: 'l1:a', version: 1 }] };

async function review(db: KeoDb, grade: Grade = Rating.Good, minutes = 1) {
  return recordReview(db, USER, {
    cardId: 'l1:a',
    grade,
    now: new Date(now.getTime() + minutes * 60_000),
    timeZone,
    durationMs: 5000,
    scheduler,
  });
}

describe('outbox', () => {
  it('records signed-in changes, never a guest’s', async () => {
    const db = await device();
    await completeLessons(db, GUEST, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    expect(await db.outbox.count()).toBe(0);
    await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    const entries = await db.outbox.toArray();
    expect(entries.map((e) => `${e.kind}:${e.table}:${e.key}`)).toEqual([
      'row:lesson_progress:l1',
      'row:card_states:l1:a',
      'delta:daily_stats:2026-12-06',
    ]);
  });

  it('keeps one entry per row, re-queued on each change', async () => {
    const db = await device();
    await saveCode(db, USER, 'p1', 'cpp', 'a', now);
    await saveCode(db, USER, 'p1', 'cpp', 'ab', now);
    const entries = await db.outbox.toArray();
    expect(entries).toHaveLength(1);
    expect(entries[0].seq).toBe(2);
  });
});

describe('push', () => {
  it('sends rows and increments, then empties the outbox', async () => {
    const db = await device();
    await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    await review(db);
    expect(await pushOutbox(db, server.remote(), USER)).toBe(5);
    expect(await pendingCount(db, USER)).toBe(0);
    expect(server.all('lesson_progress')).toMatchObject([{ lesson_id: 'l1', status: 'completed' }]);
    expect(server.all('review_log')).toHaveLength(1);
    expect(server.all('daily_stats')).toMatchObject([{ day: '2026-12-06', xp: 11, reviews: 1, lessons_completed: 1 }]);
    // Nothing local leaks into the upload.
    expect(server.all('card_states')[0]).not.toHaveProperty('owner');
  });

  it('keeps entries after a failure and retries without double-counting', async () => {
    const db = await device();
    await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    const remote = server.remote();
    // Rows land, then the increments call fails.
    const realApply = remote.applyDailyDeltas;
    remote.applyDailyDeltas = async (d) => {
      await realApply(d);
      throw new Error('lost the response');
    };
    await expect(pushOutbox(db, remote, USER)).rejects.toThrow('lost the response');
    expect(await pendingCount(db, USER)).toBe(1);
    remote.applyDailyDeltas = realApply;
    await pushOutbox(db, remote, USER);
    expect(server.all('daily_stats')).toMatchObject([{ xp: 10 }]);
  });

  it("doesn't drop a change made while its row was being pushed", async () => {
    const db = await device();
    await saveCode(db, USER, 'p1', 'cpp', 'first', now);
    const remote = server.remote();
    const realUpsert = remote.upsert;
    remote.upsert = async (table, rows) => {
      await saveCode(db, USER, 'p1', 'cpp', 'second', new Date(now.getTime() + 1000));
      await realUpsert(table, rows);
    };
    await pushOutbox(db, remote, USER);
    expect(await pendingCount(db, USER)).toBe(1);
    remote.upsert = realUpsert;
    await pushOutbox(db, remote, USER);
    expect(server.all('submissions')).toMatchObject([{ code: 'second' }]);
  });
});

describe('two devices', () => {
  it('both count XP earned on the same day', async () => {
    const a = await device();
    const b = await device();
    for (const db of [a, b]) {
      await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
      await syncOnce(db, server.remote(), USER);
    }
    await review(a);
    await review(b, Rating.Good, 2);
    await syncOnce(a, server.remote(), USER);
    await syncOnce(b, server.remote(), USER);
    await syncOnce(a, server.remote(), USER);
    // One lesson completion each device (the second is a no-op server-side for the row, but its XP was earned) +
    // one review each.
    for (const db of [a, b])
      expect(await db.daily_stats.get([USER, '2026-12-06'])).toMatchObject({ xp: 22, reviews: 2 });
    expect(await a.review_log.count()).toBe(2);
  });

  it('a newer change wins over an older offline one, on the server and on both devices', async () => {
    const a = await device();
    const b = await device();
    await saveCode(a, USER, 'p1', 'cpp', 'from a (newer)', new Date(now.getTime() + 60_000));
    await saveCode(b, USER, 'p1', 'cpp', 'from b (older, offline)', now);
    await syncOnce(a, server.remote(), USER);
    await syncOnce(b, server.remote(), USER);
    expect(server.all('submissions')).toMatchObject([{ code: 'from a (newer)' }]);
    expect(await b.submissions.get([USER, 'p1', 'cpp'])).toMatchObject({ code: 'from a (newer)' });
    expect(await pendingCount(b, USER)).toBe(0);
  });

  it('never moves a completed lesson back to in progress', async () => {
    const a = await device();
    const b = await device();
    await saveLessonStep(b, USER, theLesson, 'drill:0', new Date(now.getTime() + 3_600_000)); // later clock
    await completeLessons(a, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    await syncOnce(a, server.remote(), USER);
    await syncOnce(b, server.remote(), USER);
    expect(server.all('lesson_progress')).toMatchObject([{ status: 'completed' }]);
    expect(await b.lesson_progress.get([USER, 'l1'])).toMatchObject({ status: 'completed' });
  });

  it('a new device pulls everything in pages', async () => {
    const a = await device();
    const rows = Array.from({ length: 2500 }, (_, i) => card(`l1:c${i}`, at(i % 50)));
    await server.remote().upsert('card_states', rows);
    expect(await pullChanges(a, server.remote(), USER)).toBe(2500);
    expect(await a.card_states.where('owner').equals(USER).count()).toBe(2500);
    // Later pulls only re-read the minute before the cursor.
    server.clock += 3_600_000;
    await server.remote().upsert('card_states', [card('l1:late', at(1))]);
    expect(await pullChanges(a, server.remote(), USER)).toBe(2501); // the old rows are within the minute
    expect(await pullChanges(a, server.remote(), USER)).toBe(1);
  });
});

describe('withPending', () => {
  it("adds this device's unsent increments to the server's day", () => {
    const server = { ...day('2026-12-06', 10, 1, at(0)), goal_met: false };
    const d = (xp: number, mode: 'add' | 'max', goal: number | null): DeltaEntry => ({
      owner: USER,
      kind: 'delta',
      table: 'daily_stats',
      key: '2026-12-06',
      id: crypto.randomUUID(),
      mode,
      counters: { xp, reviews: 1, new_cards: 0, lessons_completed: 0, seconds: 0 },
      goal,
      goal_met: false,
    });
    expect(withPending(server, [d(5, 'add', 20)])).toMatchObject({ xp: 15, reviews: 2, goal_met: false });
    expect(withPending(server, [d(5, 'add', 20), d(5, 'add', 20)])).toMatchObject({ xp: 20, goal_met: true });
    expect(withPending(server, [d(8, 'max', null)])).toMatchObject({ xp: 10, reviews: 1 });
  });
});

describe('undo', () => {
  it('takes back an unsent review completely', async () => {
    const db = await device();
    await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    await pushOutbox(db, server.remote(), USER);
    const before = await db.card_states.get([USER, 'l1:a']);
    const r = await review(db);
    expect(await undoReview(db, USER, r.undo)).toBe(true);
    expect(await db.review_log.count()).toBe(0);
    expect(await db.card_states.get([USER, 'l1:a'])).toMatchObject({ reps: before!.reps, state: before!.state });
    expect(await db.daily_stats.get([USER, '2026-12-06'])).toMatchObject({ xp: 10, reviews: 0 });
    await pushOutbox(db, server.remote(), USER);
    expect(server.all('review_log')).toHaveLength(0);
    expect(server.all('daily_stats')).toMatchObject([{ xp: 10, reviews: 0 }]);
  });

  it('is refused once the review was pushed', async () => {
    const db = await device();
    await completeLessons(db, USER, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    const r = await review(db);
    await pushOutbox(db, server.remote(), USER);
    expect(await undoReview(db, USER, r.undo)).toBe(false);
    expect(await db.review_log.count()).toBe(1);
  });

  it('always works for a guest', async () => {
    const db = await device();
    await completeLessons(db, GUEST, [{ lesson: theLesson, xp: 10 }], { now, timeZone });
    const r = await recordReview(db, GUEST, {
      cardId: 'l1:a',
      grade: Rating.Again,
      now,
      timeZone,
      durationMs: 1000,
      scheduler,
    });
    expect(await undoReview(db, GUEST, r.undo)).toBe(true);
    expect(await db.daily_stats.get([GUEST, '2026-12-06'])).toMatchObject({ reviews: 0, xp: 10 });
  });
});

describe('upgrading a device from before sync', () => {
  it("queues a signed-in user's existing progress, days as 'max' increments", async () => {
    const name = `sync-upgrade-${++n}`;
    const old = new Dexie(name);
    old.version(4).stores({
      card_states: '[owner+card_id], owner, [owner+due]',
      lesson_progress: '[owner+lesson_id], owner',
      submissions: '[owner+problem_id+language], owner',
      review_log: 'id, owner, [owner+card_id], [owner+review]',
      daily_stats: '[owner+day], owner',
    });
    await old.open();
    await old.table('card_states').bulkPut([
      { ...card('x:1', at(1)), owner: USER },
      { ...card('x:2', at(1)), owner: GUEST },
    ]);
    await old.table('lesson_progress').put({ ...lesson('x', at(1)), owner: USER });
    await old.table('submissions').put({ ...submission('p', at(1)), owner: USER });
    await old.table('daily_stats').put({ ...day('2026-12-01', 25, 3, at(1)), goal_met: true, owner: USER });
    old.close();

    const db = new KeoDb(name);
    await db.open();
    dbs.push(db);
    const entries = await db.outbox.toArray();
    expect(entries.map((e) => `${e.kind}:${e.table}:${e.key}`).sort()).toEqual([
      'delta:daily_stats:2026-12-01',
      'row:card_states:x:1',
      'row:lesson_progress:x',
      'row:submissions:p|cpp',
    ]);
    expect(entries.find((e) => e.kind === 'delta')).toMatchObject({ mode: 'max', goal_met: true });
    await pushOutbox(db, server.remote(), USER);
    expect(server.all('daily_stats')).toMatchObject([{ xp: 25, reviews: 3, goal_met: true }]);
  });
});

// Keep the key list honest: the fake server keys rows the same way the push reads them back.
it('row keys match the tables’ key columns', () => {
  expect(rowKey('submissions', submission('p', at(0)) as TableRows['submissions'])).toBe(
    ROW_KEY.submissions.map((k) => submission('p', at(0))[k]).join('|'),
  );
});
