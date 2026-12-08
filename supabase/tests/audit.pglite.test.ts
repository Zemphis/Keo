// Phase 11, step 46: a standing audit of the whole schema, so a future migration can't quietly open a hole.
// Every table in public has row-level security; the anon role (the public key) can't touch any table or call any
// function; security definer functions pin their search_path; and per-account settings stay small.
import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from './pglite.ts';

// With Supabase's older auto-grant on (the worst case: anon gets every new table and function by default).
describe('schema audit (auto_expose_new_tables: true)', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb({ autoExpose: true });
  }, 60_000);

  it('turns on row-level security for every table in public', async () => {
    const { rows } = await t.db.query<{ table: string; rls: boolean }>(
      `select c.relname as table, c.relrowsecurity as rls
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r', 'p')
        order by 1`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((r) => !r.rls).map((r) => r.table)).toEqual([]);
  });

  it('gives anon no privileges on any table', async () => {
    const { rows } = await t.db.query<{ table: string; privilege: string }>(
      `select table_name as table, privilege_type as privilege
         from information_schema.role_table_grants
        where table_schema = 'public' and grantee in ('anon', 'PUBLIC')
        order by 1, 2`,
    );
    expect(rows).toEqual([]);
  });

  it('lets anon call no function in public', async () => {
    const { rows } = await t.db.query<{ fn: string }>(
      `select p.oid::regprocedure::text as fn
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prorettype <> 'trigger'::regtype
          and has_function_privilege('anon', p.oid, 'execute')
        order by 1`,
    );
    expect(rows.map((r) => r.fn)).toEqual([]);
  });

  it('pins search_path on every security definer function', async () => {
    const { rows } = await t.db.query<{ fn: string; config: string[] | null }>(
      `select p.oid::regprocedure::text as fn, p.proconfig as config
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.prosecdef`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((r) => !r.config?.some((c) => c.startsWith('search_path='))).map((r) => r.fn)).toEqual([]);
  });

  it('caps the size of profile settings', async () => {
    const user = await t.createUser('big@example.test');
    const big = JSON.stringify({ blob: 'x'.repeat(20_000) });
    await t.as(user, async (db) => {
      await expect(db.query('update public.profiles set settings = $1::jsonb', [big])).rejects.toThrow(/check/);
      await db.query('update public.profiles set settings = $1::jsonb', [JSON.stringify({ theme: 'dark' })]);
    });
  });
});
