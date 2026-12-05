-- Phase 7, step 29: the sync engine.
--
-- Devices keep an outbox of changes and push it here; they pull what changed since their last sync.
--   * synced_at   set by the server (clock_timestamp()) whenever a row is written. Clients pull rows with
--                 synced_at after their cursor. The client's own updated_at can't be used for that: device clocks
--                 drift, and an upload can arrive long after the change was made offline.
--   * newest wins card_states, lesson_progress and submissions keep the row with the newer updated_at, enforced
--                 here so an old offline change can't overwrite a newer one. A completed lesson never goes back to
--                 in progress, whatever the timestamps say.
--   * counters    daily_stats is changed only through apply_daily_deltas(): each device sends increments with a
--                 client-generated id, applied once, so two devices adding XP on the same day both count.

alter table public.card_states     add column synced_at timestamptz not null default clock_timestamp();
alter table public.lesson_progress add column synced_at timestamptz not null default clock_timestamp();
alter table public.submissions     add column synced_at timestamptz not null default clock_timestamp();
alter table public.review_log      add column synced_at timestamptz not null default clock_timestamp();
alter table public.daily_stats     add column synced_at timestamptz not null default clock_timestamp();

create index card_states_user_synced     on public.card_states (user_id, synced_at);
create index lesson_progress_user_synced on public.lesson_progress (user_id, synced_at);
create index submissions_user_synced     on public.submissions (user_id, synced_at);
create index review_log_user_synced      on public.review_log (user_id, synced_at);
create index daily_stats_user_synced     on public.daily_stats (user_id, synced_at);

-- Stamps synced_at on every write and, for tables created with the 'newest_wins' argument, skips an update that
-- is older than the stored row (returning null from a BEFORE trigger leaves the row as it was).
create function public.sync_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and tg_nargs > 0 and tg_argv[0] = 'newest_wins' then
    if tg_table_name = 'lesson_progress' then
      if old.status = 'completed' and new.status <> 'completed' then
        return null;
      end if;
      -- Completing a lesson always lands, even from a device whose clock is behind.
      if not (new.status = 'completed' and old.status <> 'completed') and new.updated_at < old.updated_at then
        return null;
      end if;
    elsif new.updated_at < old.updated_at then
      return null;
    end if;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

create trigger sync_row before insert or update on public.card_states
  for each row execute function public.sync_row('newest_wins');
create trigger sync_row before insert or update on public.lesson_progress
  for each row execute function public.sync_row('newest_wins');
create trigger sync_row before insert or update on public.submissions
  for each row execute function public.sync_row('newest_wins');
create trigger sync_row before insert on public.review_log
  for each row execute function public.sync_row();
create trigger sync_row before insert or update on public.daily_stats
  for each row execute function public.sync_row();

-- Ids of the daily_stats increments already applied, so a retried push can't count one twice. Only
-- apply_daily_deltas() touches it; ids older than 90 days are pruned (no outbox waits that long).
create table public.daily_stats_deltas (
  id         uuid primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  applied_at timestamptz not null default now()
);
create index daily_stats_deltas_user_applied on public.daily_stats_deltas (user_id, applied_at);

alter table public.daily_stats_deltas enable row level security;
revoke all on table public.daily_stats_deltas from anon, authenticated;
grant all on table public.daily_stats_deltas to service_role;

-- Applies a batch of increments to the caller's daily_stats. Each element:
--   { id: uuid, day: 'YYYY-MM-DD', xp, reviews, new_cards, lessons_completed, seconds: int >= 0,
--     goal: int (the daily goal in effect), goal_met: bool, mode: 'add' | 'max' }
-- 'add' adds the counters. 'max' keeps the larger of each counter: used to upload days recorded before this
-- engine existed and to import a backup, where the same activity may already be on the server.
-- A day is met once its XP reaches the goal sent with any increment, or an increment says so.
-- Returns how many increments were new.
create function public.apply_daily_deltas(deltas jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid     uuid := auth.uid();
  d       jsonb;
  is_max  boolean;
  goal    integer;
  applied integer := 0;
begin
  if uid is null then
    raise exception 'apply_daily_deltas: not signed in' using errcode = '42501';
  end if;
  if jsonb_typeof(deltas) <> 'array' or jsonb_array_length(deltas) > 1000 then
    raise exception 'apply_daily_deltas: expected an array of at most 1000 increments' using errcode = '22023';
  end if;

  for d in select value from jsonb_array_elements(deltas) loop
    insert into public.daily_stats_deltas (id, user_id) values ((d ->> 'id')::uuid, uid)
      on conflict (id) do nothing;
    if not found then
      continue;
    end if;
    is_max := coalesce(d ->> 'mode', 'add') = 'max';
    goal := coalesce((d ->> 'goal')::integer, 2147483647);

    insert into public.daily_stats as s
      (user_id, day, xp, reviews, new_cards, lessons_completed, seconds, goal_met, updated_at)
    values (
      uid,
      (d ->> 'day')::date,
      greatest(coalesce((d ->> 'xp')::integer, 0), 0),
      greatest(coalesce((d ->> 'reviews')::integer, 0), 0),
      greatest(coalesce((d ->> 'new_cards')::integer, 0), 0),
      greatest(coalesce((d ->> 'lessons_completed')::integer, 0), 0),
      greatest(coalesce((d ->> 'seconds')::integer, 0), 0),
      coalesce((d ->> 'goal_met')::boolean, false) or greatest(coalesce((d ->> 'xp')::integer, 0), 0) >= goal,
      now()
    )
    on conflict (user_id, day) do update set
      xp                = case when is_max then greatest(s.xp, excluded.xp) else s.xp + excluded.xp end,
      reviews           = case when is_max then greatest(s.reviews, excluded.reviews) else s.reviews + excluded.reviews end,
      new_cards         = case when is_max then greatest(s.new_cards, excluded.new_cards) else s.new_cards + excluded.new_cards end,
      lessons_completed = case when is_max then greatest(s.lessons_completed, excluded.lessons_completed)
                               else s.lessons_completed + excluded.lessons_completed end,
      seconds           = case when is_max then greatest(s.seconds, excluded.seconds) else s.seconds + excluded.seconds end,
      goal_met          = s.goal_met or excluded.goal_met
                          or (case when is_max then greatest(s.xp, excluded.xp) else s.xp + excluded.xp end) >= goal,
      updated_at        = now();
    applied := applied + 1;
  end loop;

  delete from public.daily_stats_deltas where user_id = uid and applied_at < now() - interval '90 days';
  return applied;
end;
$$;

revoke execute on function public.apply_daily_deltas(jsonb) from public, anon;
grant execute on function public.apply_daily_deltas(jsonb) to authenticated, service_role;
