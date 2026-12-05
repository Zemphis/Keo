import type { SupabaseClient } from '@supabase/supabase-js';
import { ROW_KEY, type TableName } from '../db/types';
import type { Pulled, SyncRemote } from './engine';

/** The sync engine's server side on Supabase. Row-level security limits every call to `userId`'s rows. */
export function supabaseSync(client: SupabaseClient, userId: string): SyncRemote {
  return {
    async upsert(table, rows) {
      const payload = rows.map((r) => ({ ...r, user_id: userId }));
      const { error } =
        table === 'review_log'
          ? await client.from(table).upsert(payload, { onConflict: 'id', ignoreDuplicates: true })
          : await client.from(table).upsert(payload, { onConflict: ['user_id', ...ROW_KEY[table]].join(',') });
      if (error) throw new Error(`${table}: ${error.message}`);
    },
    async applyDailyDeltas(deltas) {
      const payload = deltas.map((d) => ({
        id: d.id,
        day: d.key,
        mode: d.mode,
        goal: d.goal,
        goal_met: d.goal_met,
        ...d.counters,
      }));
      const { error } = await client.rpc('apply_daily_deltas', { deltas: payload });
      if (error) throw new Error(`daily_stats: ${error.message}`);
    },
    async pullSince<T extends TableName>(table: T, since: string | null, limit: number) {
      let q = client.from(table).select('*').eq('user_id', userId);
      if (since) q = q.gt('synced_at', since);
      const { data, error } = await q.order('synced_at', { ascending: true }).limit(limit);
      if (error) throw new Error(`${table}: ${error.message}`);
      return (data ?? []) as Pulled<T>[];
    },
  };
}
