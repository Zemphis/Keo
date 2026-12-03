// An in-process Postgres (PGlite) with just enough of Supabase's setup to run our migrations and
// exercise row-level security: the anon/authenticated roles, an auth.users table and auth.uid().
// The hosted-project suite (rls.hosted.test.ts) checks the same rules against real Supabase.
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS = join(import.meta.dirname, '..', 'migrations');

const SUPABASE_STUB = /* sql */ `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  -- Supabase reads the caller's id from the JWT's sub claim.
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;

  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
`;

// Projects with auto_expose_new_tables on (the older default) grant every new table in public to the
// API roles; with it off (newer projects), tables start with no grants. Migrations must work both ways.
const AUTO_EXPOSE = /* sql */ `
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export interface TestDb {
  db: PGlite;
  /** Creates an auth user (firing the profile trigger) and returns its id. */
  createUser(email: string, meta?: Record<string, unknown>): Promise<string>;
  /** Runs `fn` as a signed-in user (role authenticated, auth.uid() = userId), or as anon with null. */
  as<T>(userId: string | null, fn: (db: PGlite) => Promise<T>): Promise<T>;
}

export async function createTestDb({ autoExpose }: { autoExpose: boolean }): Promise<TestDb> {
  const db = await PGlite.create();
  await db.exec(SUPABASE_STUB);
  if (autoExpose) await db.exec(AUTO_EXPOSE);
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    try {
      await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
    } catch (e) {
      throw new Error(`Migration ${file} failed: ${(e as Error).message}`, { cause: e });
    }
  }

  return {
    db,
    async createUser(email, meta = {}) {
      const { rows } = await db.query<{ id: string }>(
        'insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id',
        [email, JSON.stringify(meta)],
      );
      return rows[0].id;
    },
    async as(userId, fn) {
      await db.exec(userId ? 'set role authenticated' : 'set role anon');
      await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
      try {
        return await fn(db);
      } finally {
        await db.exec('reset role');
        await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
      }
    },
  };
}
