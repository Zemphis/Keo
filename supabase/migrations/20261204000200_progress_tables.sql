-- Phase 2, step 10: per-user progress tables, mirrored in IndexedDB (src/db).
--
-- Rules shared by every table:
--   * user_id defaults to the caller and must equal auth.uid() (row-level security).
--   * updated_at is set by the client that made the change; on sync the newer row wins.
--   * Content ids (card_id, lesson_id, problem_id) are the stable ids from the static content files;
--     *_version records which content version the row was made against.
--   * Deleting the auth user cascades to every row.

-- FSRS state per card (fields mirror ts-fsrs's Card).
create table public.card_states (
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id        text not null check (char_length(card_id) between 1 and 200),
  card_version   integer not null default 1,
  due            timestamptz not null,
  stability      double precision not null default 0,
  difficulty     double precision not null default 0,
  elapsed_days   integer not null default 0,
  scheduled_days integer not null default 0,
  learning_steps integer not null default 0,
  reps           integer not null default 0,
  lapses         integer not null default 0,
  state          smallint not null default 0 check (state between 0 and 3), -- New, Learning, Review, Relearning
  last_review    timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, card_id)
);
create index card_states_user_due on public.card_states (user_id, due);

create table public.lesson_progress (
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id      text not null check (char_length(lesson_id) between 1 and 200),
  lesson_version integer not null default 1,
  status         text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  -- Where the learner is inside the lesson (Learn → Drill → Code), so they can resume.
  step           text check (char_length(step) <= 100),
  xp             integer not null default 0 check (xp >= 0),
  completed_at   timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Latest code per problem and language.
create table public.submissions (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  problem_id  text not null check (char_length(problem_id) between 1 and 200),
  language    text not null check (language in ('cpp', 'python')),
  code        text not null default '' check (char_length(code) <= 100000),
  -- Result of the last Submit (hidden tests); null until submitted once.
  status      text check (status in ('accepted', 'wrong_answer', 'compile_error', 'runtime_error', 'timeout')),
  solved_at   timestamptz,
  updated_at  timestamptz not null default now(),
  primary key (user_id, problem_id, language)
);

-- Append-only history of every review (fields mirror ts-fsrs's ReviewLog). The client generates
-- the id so a retried upload can't insert the same review twice.
create table public.review_log (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id           text not null check (char_length(card_id) between 1 and 200),
  rating            smallint not null check (rating between 1 and 4), -- Again, Hard, Good, Easy
  state             smallint not null check (state between 0 and 3),
  due               timestamptz not null,
  stability         double precision not null,
  difficulty        double precision not null,
  elapsed_days      integer not null default 0,
  last_elapsed_days integer not null default 0,
  scheduled_days    integer not null,
  learning_steps    integer not null default 0,
  review            timestamptz not null,
  duration_ms       integer check (duration_ms >= 0),
  created_at        timestamptz not null default now()
);
create index review_log_user_card on public.review_log (user_id, card_id, review);
create index review_log_user_review on public.review_log (user_id, review);

-- One row per user per local calendar day (in the profile's time zone). Streaks are computed from this.
create table public.daily_stats (
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day               date not null,
  xp                integer not null default 0 check (xp >= 0),
  reviews           integer not null default 0 check (reviews >= 0),
  new_cards         integer not null default 0 check (new_cards >= 0),
  lessons_completed integer not null default 0 check (lessons_completed >= 0),
  seconds           integer not null default 0 check (seconds >= 0),
  updated_at        timestamptz not null default now(),
  primary key (user_id, day)
);

-- ---------------------------------------------------------------------------------------------
-- Row-level security. `(select auth.uid())` is evaluated once per statement instead of per row.

alter table public.card_states     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.submissions     enable row level security;
alter table public.review_log      enable row level security;
alter table public.daily_stats     enable row level security;

revoke all on table public.card_states, public.lesson_progress, public.submissions, public.review_log, public.daily_stats
  from anon;

-- Full read/write on your own rows for the mutable tables.
create policy "card_states: own rows" on public.card_states
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "lesson_progress: own rows" on public.lesson_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "submissions: own rows" on public.submissions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "daily_stats: own rows" on public.daily_stats
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- review_log: read and append only. No update/delete policy, and the privileges are revoked too.
create policy "review_log: read own" on public.review_log
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "review_log: append own" on public.review_log
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

revoke update, delete, truncate on table public.review_log from authenticated;
