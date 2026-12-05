-- Phase 6: the problem workspace keeps how the current attempt at a problem is going.
--   hints_used  how many of the problem's three hint tiers the learner has revealed in the current attempt
--               (lowers the XP for solving it; a re-solve from the review queue starts again at 0).
--   gave_up_at  when the learner last chose "show solution" without solving; null otherwise. Together with
--               solved_at it decides whether the editorial and reference solution are shown.
alter table public.submissions
  add column hints_used smallint not null default 0 check (hints_used between 0 and 3),
  add column gave_up_at timestamptz;
