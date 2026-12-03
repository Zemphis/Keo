-- Phase 2, step 9: one profile row per account, created by a trigger on first sign-in.

create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url   text check (char_length(avatar_url) <= 2048),
  -- IANA zone (e.g. 'Australia/Adelaide'). Null until the app fills it in from the browser;
  -- streaks and daily goals (Phase 7) are computed in this zone so devices agree.
  timezone     text check (char_length(timezone) <= 64),
  daily_goal   integer not null default 20 check (daily_goal between 1 and 1000),
  settings     jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  created_at   timestamptz not null default now(),
  -- Set by the client that made the change; the newer value wins when two devices disagree.
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Keo: per-account settings. Created by handle_new_user(); rows are never inserted by clients.';

alter table public.profiles enable row level security;

-- Signed-in users can read and change only their own profile. There is no insert policy (the trigger
-- creates the row) and no delete policy (deleting the auth user cascades).
create policy "profiles: read own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.profiles from anon;
revoke insert, delete, truncate, references, trigger on table public.profiles from authenticated;

-- Creates the profile when Supabase Auth creates the user (first Google sign-in or first magic link).
-- security definer so it can write past RLS; an empty search_path so nothing can be shadowed.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    left(
      nullif(
        coalesce(
          new.raw_user_meta_data ->> 'full_name',
          new.raw_user_meta_data ->> 'name',
          split_part(new.email, '@', 1)
        ),
        ''
      ),
      80
    ),
    left(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'), 2048)
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
