-- Phase 11, step 46: hardening before launch. The schema review found every table behind row-level security, anon
-- with no grants and the security definer functions pinned to an empty search_path (supabase/tests/audit.pglite.test.ts
-- now checks all of that on every run). Two gaps are closed here.

-- 1. Settings is free-form JSON the client writes. Keo stores a handful of keys; 16 kB leaves room to grow while
--    stopping anyone from parking megabytes in a free-tier database through the public API.
alter table public.profiles
  add constraint profiles_settings_size check (pg_column_size(settings) <= 16384);

-- 2. The sync trigger function was left executable by everyone (Postgres grants EXECUTE to PUBLIC by default). It
--    returns `trigger`, so it can't be called through the API anyway; revoke it so the grants say what they mean.
revoke execute on function public.sync_row() from public, anon, authenticated;
