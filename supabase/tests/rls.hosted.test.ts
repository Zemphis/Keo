// Row-level security against the real hosted project, through the same API the app uses.
// Two throwaway users are created with the service-role key, each signs in with the public anon
// key, and the suite proves neither can see or change the other's rows. Deleting the users at the
// end removes their rows (on delete cascade). Run with `npm run test:rls`.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { KEY, MUTABLE, PROGRESS_TABLES, sampleRows, type ProgressTable } from './fixtures.ts';

const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const configured = Boolean(url && anonKey && serviceKey) && !url!.includes('your-project-ref');

if (!configured)
  console.warn(
    'RLS hosted suite skipped: set VITE_SUPABASE_URL/ANON_KEY (.env.local) and SUPABASE_SERVICE_ROLE_KEY (.env.test.local).',
  );

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

interface TestUser {
  id: string;
  client: SupabaseClient;
}

describe.skipIf(!configured)('row-level security on the hosted project', () => {
  let admin: SupabaseClient;
  const users: TestUser[] = [];
  let alice: TestUser;
  let bob: TestUser;
  let anon: SupabaseClient;
  const aliceRows = sampleRows('alice');

  async function makeUser(name: string): Promise<TestUser> {
    const email = `rls-${name}-${crypto.randomUUID().slice(0, 8)}@example.test`;
    const password = `${crypto.randomUUID()}Aa1!`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: `RLS ${name}` },
    });
    if (error) throw error;
    const user = { id: data.user.id, client: createClient(url!, anonKey!, noSession) };
    users.push(user);
    const { error: signInError } = await user.client.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
    return user;
  }

  beforeAll(async () => {
    admin = createClient(url!, serviceKey!, noSession);
    anon = createClient(url!, anonKey!, noSession);
    alice = await makeUser('alice');
    bob = await makeUser('bob');
    for (const table of PROGRESS_TABLES) {
      const { error } = await alice.client.from(table).insert(aliceRows[table]);
      if (error) throw new Error(`${table}: ${error.message}`);
    }
  });

  afterAll(async () => {
    for (const u of users) await admin.auth.admin.deleteUser(u.id);
  });

  it('creates a profile on sign-up that only its owner can see', async () => {
    const own = await alice.client.from('profiles').select('user_id, display_name');
    expect(own.error).toBeNull();
    expect(own.data).toEqual([{ user_id: alice.id, display_name: 'RLS alice' }]);

    const other = await bob.client.from('profiles').select('user_id').eq('user_id', alice.id);
    expect(other.data).toEqual([]);

    const upd = await bob.client.from('profiles').update({ display_name: 'pwned' }).eq('user_id', alice.id).select();
    expect(upd.data ?? []).toEqual([]);
  });

  describe.each(PROGRESS_TABLES)('%s', (table: ProgressTable) => {
    const key = KEY[table];
    const [col, value] = MUTABLE[table];

    it('is visible to its owner only', async () => {
      const own = await alice.client.from(table).select('user_id');
      expect(own.data).toEqual([{ user_id: alice.id }]);
      const other = await bob.client.from(table).select('*');
      expect(other.error).toBeNull();
      expect(other.data).toEqual([]);
    });

    it("can't be changed or deleted by another user", async () => {
      const target = aliceRows[table][key] as string;
      const upd = await bob.client
        .from(table)
        .update({ [col]: value })
        .eq(key, target)
        .select();
      expect(upd.data ?? []).toEqual([]);
      const del = await bob.client.from(table).delete().eq(key, target).select();
      expect(del.data ?? []).toEqual([]);
      const still = await admin.from(table).select(key).eq('user_id', alice.id);
      expect(still.data).toHaveLength(1);
    });

    it("rejects rows written into someone else's account", async () => {
      const { error } = await bob.client.from(table).insert({ ...sampleRows('forged')[table], user_id: alice.id });
      expect(error?.message).toMatch(/row-level security/);
    });

    it('returns nothing to signed-out requests', async () => {
      const { data, error } = await anon.from(table).select('*');
      // Revoked from anon: PostgREST reports permission denied.
      expect(data ?? []).toEqual([]);
      expect(error).not.toBeNull();
    });
  });

  // Phase 7: the sync engine's RPCs, through PostgREST as the app calls them.
  it('applies daily increments once each, to the caller only', async () => {
    const id = crypto.randomUUID();
    const deltas = [{ id, day: '2026-12-01', xp: 7, reviews: 2, goal: 5, mode: 'add' }];
    expect((await bob.client.rpc('apply_daily_deltas', { deltas })).error).toBeNull();
    expect((await bob.client.rpc('apply_daily_deltas', { deltas })).error).toBeNull(); // a retry
    const { data } = await bob.client.from('daily_stats').select('xp, reviews, goal_met').eq('day', '2026-12-01');
    expect(data).toEqual([{ xp: 7, reviews: 2, goal_met: true }]);
    const theirs = await admin.from('daily_stats').select('xp').eq('user_id', alice.id).eq('day', '2026-12-01');
    expect(theirs.data).toEqual([]);
    expect((await anon.rpc('apply_daily_deltas', { deltas: [] })).error).not.toBeNull();
  });

  it('lets a user delete their own account and its rows', async () => {
    const carol = await makeUser('carol');
    await carol.client.from('card_states').insert(sampleRows('carol').card_states);
    expect((await carol.client.rpc('delete_my_account')).error).toBeNull();
    const { data } = await admin.auth.admin.getUserById(carol.id);
    expect(data.user).toBeNull();
    const rows = await admin.from('card_states').select('card_id').eq('user_id', carol.id);
    expect(rows.data).toEqual([]);
    users.splice(users.indexOf(carol), 1); // already gone
  });

  it('keeps review_log append-only for its owner', async () => {
    const upd = await alice.client.from('review_log').update({ rating: 1 }).eq('id', aliceRows.review_log.id).select();
    expect(upd.error).not.toBeNull();
    const del = await alice.client.from('review_log').delete().eq('id', aliceRows.review_log.id).select();
    expect(del.error).not.toBeNull();
  });
});
