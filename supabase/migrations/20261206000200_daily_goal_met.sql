-- Phase 7, step 27: streaks count the days the daily goal was met.
--   goal_met  true once the day's XP reached the daily goal in effect at the time. It only ever turns on, so
--             raising the goal later doesn't break a streak that was earned under the old one.
alter table public.daily_stats
  add column goal_met boolean not null default false;

-- Existing days: judge them against the account's current goal.
update public.daily_stats d
set goal_met = d.xp >= p.daily_goal
from public.profiles p
where p.user_id = d.user_id;
