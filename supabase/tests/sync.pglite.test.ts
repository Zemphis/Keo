// The server half of the sync engine (migration *_sync.sql): synced_at stamps, newest-wins updates and the
// daily_stats increments RPC, run in an in-process Postgres.
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from './pglite.ts';

const T0 = '2026-12-06T10:00:00.000Z';
const T1 = '2026-12-06T11:00:00.000Z';

const deltas = (db: PGlite, list: Record<string, unknown>[]) =>
  db.query<{ n: number }>('select public.apply_daily_deltas($1::jsonb) as n', [JSON.stringify(list)]);

describe.each([{ autoExpose: true }, { autoExpose: false }])('sync (auto_expose: $autoExpose)', ({ autoExpose }) => {
  let t: TestDb;
  let alice: string;
  let bob: string;

  beforeAll(async () => {
    t = await createTestDb({ autoExpose });
    alice = await t.createUser('alice@example.test');
    bob = await t.createUser('bob@example.test');
  }, 60_000);

  describe('synced_at', () => {
    it('is set by the server on insert and update, whatever the client sends', async () => {
      await t.as(alice, async (db) => {
        await db.query(
          `insert into public.card_states (card_id, due, updated_at, synced_at) values ('c1', now(), $1, '2000-01-01')`,
          [T0],
        );
        const first = (
          await db.query<{ s: Date }>(`select synced_at as s from public.card_states where card_id = 'c1'`)
        ).rows[0].s;
        expect(first.getFullYear()).toBeGreaterThan(2000);
        await db.query(`update public.card_states set reps = 1, updated_at = $1 where card_id = 'c1'`, [T1]);
        const second = (
          await db.query<{ s: Date }>(`select synced_at as s from public.card_states where card_id = 'c1'`)
        ).rows[0].s;
        expect(second.getTime()).toBeGreaterThan(first.getTime());
      });
    });
  });

  describe('newest wins', () => {
    it('skips an update older than the stored row', async () => {
      await t.as(alice, async (db) => {
        await db.query(
          `insert into public.submissions (problem_id, language, code, updated_at) values ('p1', 'cpp', 'new', $1)`,
          [T1],
        );
        // An upsert from a device that was offline with an older edit.
        await db.query(
          `insert into public.submissions (problem_id, language, code, updated_at) values ('p1', 'cpp', 'old', $1)
           on conflict (user_id, problem_id, language) do update set code = excluded.code, updated_at = excluded.updated_at`,
          [T0],
        );
        const { rows } = await db.query<{ code: string }>(
          `select code from public.submissions where problem_id = 'p1'`,
        );
        expect(rows).toEqual([{ code: 'new' }]);
      });
    });

    it('never moves a completed lesson back to in progress, and always lands a completion', async () => {
      await t.as(alice, async (db) => {
        const upsert = (status: string, at: string) =>
          db.query(
            `insert into public.lesson_progress (lesson_id, status, updated_at) values ('l1', $1, $2)
             on conflict (user_id, lesson_id) do update set status = excluded.status, updated_at = excluded.updated_at`,
            [status, at],
          );
        await upsert('in_progress', T1);
        await upsert('completed', T0); // older clock, still a completion
        await upsert('in_progress', '2026-12-07T00:00:00Z'); // newer, but would undo the completion
        const { rows } = await db.query<{ status: string }>(
          `select status from public.lesson_progress where lesson_id = 'l1'`,
        );
        expect(rows).toEqual([{ status: 'completed' }]);
      });
    });
  });

  describe('apply_daily_deltas', () => {
    const day = '2026-12-06';
    const stats = (db: PGlite) =>
      db
        .query<{ xp: number; reviews: number; goal_met: boolean }>(
          'select xp, reviews, goal_met from public.daily_stats where day = $1',
          [day],
        )
        .then((r) => r.rows[0]);

    it('adds increments from several devices and applies each id once', async () => {
      const a = crypto.randomUUID();
      const b = crypto.randomUUID();
      await t.as(bob, async (db) => {
        expect((await deltas(db, [{ id: a, day, xp: 5, reviews: 5, goal: 20 }])).rows[0].n).toBe(1);
        expect((await deltas(db, [{ id: b, day, xp: 10, reviews: 1, goal: 20 }])).rows[0].n).toBe(1);
        // A retried push of the first batch.
        expect((await deltas(db, [{ id: a, day, xp: 5, reviews: 5, goal: 20 }])).rows[0].n).toBe(0);
        expect(await stats(db)).toEqual({ xp: 15, reviews: 6, goal_met: false });
      });
    });

    it('marks the day met when the summed XP reaches the goal', async () => {
      await t.as(bob, async (db) => {
        await deltas(db, [{ id: crypto.randomUUID(), day, xp: 5, goal: 20 }]);
        expect(await stats(db)).toMatchObject({ xp: 20, goal_met: true });
      });
    });

    it("keeps the larger counter in 'max' mode", async () => {
      await t.as(bob, async (db) => {
        await deltas(db, [{ id: crypto.randomUUID(), day, xp: 12, reviews: 40, mode: 'max', goal: 20 }]);
        expect(await stats(db)).toMatchObject({ xp: 20, reviews: 40 });
      });
    });

    it("only changes the caller's own rows", async () => {
      await t.as(alice, async (db) => {
        await deltas(db, [{ id: crypto.randomUUID(), day, xp: 1, goal: 20 }]);
        expect(await stats(db)).toEqual({ xp: 1, reviews: 0, goal_met: false });
      });
      await t.as(bob, async (db) => expect((await stats(db)).xp).toBe(20));
    });

    it('is closed to anon and hides the applied ids', async () => {
      await t.as(null, async (db) => {
        await expect(deltas(db, [])).rejects.toThrow(/permission denied/);
      });
      await t.as(bob, async (db) => {
        await expect(db.query('select * from public.daily_stats_deltas')).rejects.toThrow(/permission denied/);
      });
    });

    it('rejects anything but an array', async () => {
      await t.as(bob, async (db) => {
        await expect(db.query(`select public.apply_daily_deltas('{}'::jsonb)`)).rejects.toThrow(/expected an array/);
      });
    });
  });
});

describe('delete_my_account', () => {
  it("deletes the caller's account and every row they own, and nobody else's", async () => {
    const t = await createTestDb({ autoExpose: false });
    const carol = await t.createUser('carol@example.test');
    const dave = await t.createUser('dave@example.test');
    for (const user of [carol, dave])
      await t.as(user, async (db) => {
        await db.query(`insert into public.card_states (card_id, due) values ('c', now())`);
        await deltas(db, [{ id: crypto.randomUUID(), day: '2026-12-06', xp: 3, goal: 20 }]);
      });
    await t.as(carol, (db) => db.query('select public.delete_my_account()'));
    const users = await t.db.query<{ id: string }>('select id from auth.users');
    expect(users.rows.map((r) => r.id)).toEqual([dave]);
    for (const table of ['profiles', 'card_states', 'daily_stats', 'daily_stats_deltas']) {
      const { rows } = await t.db.query<{ user_id: string }>(`select user_id from public.${table}`);
      expect(rows.map((r) => r.user_id)).toEqual([dave]);
    }
    await t.as(null, async (db) => {
      await expect(db.query('select public.delete_my_account()')).rejects.toThrow(/permission denied/);
    });
  }, 60_000);
});
