// Runs every migration in an in-process Postgres and proves row-level security keeps each user's
// rows private. Part of `npm test`, so it runs in CI without a Supabase project or Docker.
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { KEY, MUTABLE, PROGRESS_TABLES, sampleRows, type ProgressTable } from './fixtures.ts';
import { createTestDb, type TestDb } from './pglite.ts';

function insert(db: PGlite, table: string, row: Record<string, unknown>) {
  const cols = Object.keys(row);
  const params = cols.map((_, i) => `$${i + 1}`).join(', ');
  return db.query(`insert into public.${table} (${cols.join(', ')}) values (${params})`, Object.values(row));
}

const count = async (db: PGlite, sql: string, params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(`select count(*)::int as n from (${sql}) q`, params)).rows[0].n);

// Run everything twice: with Supabase's older auto-grant of new tables, and without it (newer
// projects), so the migrations' own GRANTs are what make the tables usable.
describe.each([{ autoExpose: true }, { autoExpose: false }])(
  'auto_expose_new_tables: $autoExpose',
  ({ autoExpose }) => {
    let t: TestDb;
    let alice: string;
    let bob: string;
    let aliceRows: Record<ProgressTable, Record<string, unknown>>;

    beforeAll(async () => {
      t = await createTestDb({ autoExpose });
      alice = await t.createUser('alice@example.test', { full_name: 'Alice Example', avatar_url: 'https://img/a.png' });
      bob = await t.createUser('bob@example.test');
      aliceRows = sampleRows('alice');
      await t.as(alice, async (db) => {
        for (const table of PROGRESS_TABLES) await insert(db, table, aliceRows[table]);
      });
    }, 60_000);

    describe('profiles', () => {
      it('are created by the sign-up trigger from the provider metadata', async () => {
        const { rows } = await t.db.query<{ user_id: string; display_name: string; avatar_url: string | null }>(
          'select user_id, display_name, avatar_url from public.profiles order by display_name',
        );
        expect(rows).toEqual([
          { user_id: alice, display_name: 'Alice Example', avatar_url: 'https://img/a.png' },
          { user_id: bob, display_name: 'bob', avatar_url: null }, // falls back to the email's local part
        ]);
      });

      it('can be read and updated only by their owner', async () => {
        await t.as(bob, async (db) => {
          expect(await count(db, 'select * from public.profiles')).toBe(1);
          const { affectedRows } = await db.query(
            `update public.profiles set display_name = 'pwned' where user_id = $1`,
            [alice],
          );
          expect(affectedRows).toBe(0);
          const own = await db.query(`update public.profiles set timezone = 'Australia/Adelaide' where user_id = $1`, [
            bob,
          ]);
          expect(own.affectedRows).toBe(1);
        });
      });

      it('cannot be inserted or deleted by clients', async () => {
        await t.as(bob, async (db) => {
          await expect(db.query('insert into public.profiles (user_id) values ($1)', [bob])).rejects.toThrow(
            /permission denied/,
          );
          await expect(db.query('delete from public.profiles where user_id = $1', [bob])).rejects.toThrow(
            /permission denied/,
          );
        });
      });

      it('cannot move a profile to another user id', async () => {
        await t.as(bob, async (db) => {
          await expect(
            db.query('update public.profiles set user_id = $1 where user_id = $2', [alice, bob]),
          ).rejects.toThrow(/row-level security|duplicate key/);
        });
      });
    });

    describe.each(PROGRESS_TABLES)('%s', (table) => {
      const key = KEY[table];
      const [col, value] = MUTABLE[table];

      it('defaults user_id to the caller and lets the owner read their row', async () => {
        await t.as(alice, async (db) => {
          const { rows } = await db.query<{ user_id: string }>(`select user_id from public.${table}`);
          expect(rows).toEqual([{ user_id: alice }]);
        });
      });

      it('lets the owner change their own row', async () => {
        if (table === 'review_log') return; // append-only, covered below
        await t.as(alice, async (db) => {
          const upd = await db.query(`update public.${table} set ${col} = ${col} where ${key} = $1`, [
            aliceRows[table][key],
          ]);
          expect(upd.affectedRows).toBe(1);
        });
      });

      it("is invisible to another user, who can't change or delete it", async () => {
        await t.as(bob, async (db) => {
          expect(await count(db, `select * from public.${table}`)).toBe(0);
          const target = aliceRows[table][key];
          if (table !== 'review_log') {
            const upd = await db.query(`update public.${table} set ${col} = $1 where ${key} = $2`, [value, target]);
            expect(upd.affectedRows).toBe(0);
            const del = await db.query(`delete from public.${table} where ${key} = $1`, [target]);
            expect(del.affectedRows).toBe(0);
          }
        });
        // Still intact.
        expect(await count(t.db, `select * from public.${table} where user_id = $1`, [alice])).toBe(1);
      });

      it("rejects inserting a row into someone else's account", async () => {
        await t.as(bob, async (db) => {
          const row = { ...sampleRows('forged')[table], user_id: alice };
          await expect(insert(db, table, row)).rejects.toThrow(/row-level security/);
        });
      });

      it('is closed to signed-out (anon) requests', async () => {
        await t.as(null, async (db) => {
          await expect(db.query(`select * from public.${table}`)).rejects.toThrow(/permission denied/);
        });
      });
    });

    describe('review_log', () => {
      it('is append-only, even for its owner', async () => {
        await t.as(alice, async (db) => {
          await expect(db.query('update public.review_log set rating = 1')).rejects.toThrow(/permission denied/);
          await expect(db.query('delete from public.review_log')).rejects.toThrow(/permission denied/);
        });
      });

      it('rejects a duplicate id, so a retried upload cannot double-count', async () => {
        await t.as(alice, async (db) => {
          await expect(insert(db, 'review_log', aliceRows.review_log)).rejects.toThrow(/duplicate key/);
        });
      });
    });

    describe('check constraints', () => {
      it('reject out-of-range values', async () => {
        await t.as(bob, async (db) => {
          await expect(
            insert(db, 'card_states', { card_id: 'x', due: new Date().toISOString(), state: 7 }),
          ).rejects.toThrow(/check constraint/);
          await expect(insert(db, 'submissions', { problem_id: 'p', language: 'java', code: '' })).rejects.toThrow(
            /check constraint/,
          );
          await expect(insert(db, 'daily_stats', { day: '2026-12-04', xp: -1 })).rejects.toThrow(/check constraint/);
          await expect(
            insert(db, 'submissions', { problem_id: 'p', language: 'cpp', code: '', hints_used: 4 }),
          ).rejects.toThrow(/check constraint/);
        });
      });
    });

    describe('deleting an account', () => {
      it('removes every row the user owns', async () => {
        const carol = await t.createUser('carol@example.test');
        await t.as(carol, async (db) => {
          for (const table of PROGRESS_TABLES) await insert(db, table, sampleRows('carol')[table]);
        });
        await t.db.query('delete from auth.users where id = $1', [carol]);
        for (const table of [...PROGRESS_TABLES, 'profiles'])
          expect(await count(t.db, `select * from public.${table} where user_id = $1`, [carol])).toBe(0);
      });
    });
  },
);
