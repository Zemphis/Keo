-- Explicit table privileges for the Data API roles.
--
-- Projects with `auto_expose_new_tables` off (the newer Supabase default) don't grant new tables in
-- public to anon/authenticated/service_role, so the earlier migrations' tables answered
-- "permission denied" even to their owners. Grant exactly what the RLS policies are written for;
-- row-level security still limits every row to its owner. anon gets nothing.

grant usage on schema public to authenticated, service_role;

-- Created by the sign-up trigger; users read and edit their own.
grant select, update on table public.profiles to authenticated;

grant select, insert, update, delete on table
  public.card_states,
  public.lesson_progress,
  public.submissions,
  public.daily_stats
  to authenticated;

-- Append-only.
grant select, insert on table public.review_log to authenticated;

-- Server-side admin access (tests, future Edge Functions); bypasses RLS by design.
grant all on table
  public.profiles,
  public.card_states,
  public.lesson_progress,
  public.submissions,
  public.review_log,
  public.daily_stats
  to service_role;
