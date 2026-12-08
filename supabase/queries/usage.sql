-- Free-tier usage checks for the production project (ROADMAP step 46). Paste into the dashboard's SQL editor;
-- read-only.

-- Database size and the largest tables (free plan limit: 500 MB).
select pg_size_pretty(pg_database_size(current_database())) as database_size;

select c.relname as table,
       pg_size_pretty(pg_total_relation_size(c.oid)) as total_size,
       c.reltuples::bigint as approx_rows
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r'
 order by pg_total_relation_size(c.oid) desc;

-- Accounts: total, and new in the last 7 days.
select count(*) as accounts,
       count(*) filter (where created_at > now() - interval '7 days') as new_this_week
  from auth.users;

-- The accounts storing the most rows (a sudden outlier is worth a look).
select user_id,
       sum(n) as rows
  from (
    select user_id, count(*) as n from public.review_log group by user_id
    union all select user_id, count(*) from public.card_states group by user_id
    union all select user_id, count(*) from public.submissions group by user_id
    union all select user_id, count(*) from public.lesson_progress group by user_id
  ) t
 group by user_id
 order by rows desc
 limit 10;
