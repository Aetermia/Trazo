-- Replanteo v2 part 2: route_stats v2, RLS updates and triggers. Separate
-- from 0006 because these reference the new route_status value 'hidden',
-- which cannot be used in the same transaction that adds it.

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.can_publish_routes()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('creator', 'admin')
  )
$$;

-- route_stats v2 (SPEC v2 sections 2 and 5): type by plurality, mode, rating
-- from route_ratings (one per person), completions and started events.
drop view if exists route_stats;
create or replace view route_stats
with (security_invoker = true) as
with stop_counts as (
  select
    s.route_id,
    count(*)                        as stops_count,
    coalesce(sum(s.stay_minutes),0) as stay_minutes_total
  from route_stops s
  group by s.route_id
),
group_counts as (
  select
    s.route_id,
    p.category_group,
    count(*) as n
  from route_stops s
  join places p on p.id = s.place_id
  group by s.route_id, p.category_group
),
primary_type as (
  select distinct on (route_id) route_id, category_group as primary_type_raw
  from group_counts
  order by route_id, n desc
),
-- Majority tie means no clear type: the author confirms it anyway (v2 S6).
type_counts as (
  select route_id, count(*) as groups
  from group_counts
  group by route_id
),
top_groups as (
  select gc.route_id
  from group_counts gc
  join type_counts tc on tc.route_id = gc.route_id
  where gc.n = (
    select max(g2.n) from group_counts g2 where g2.route_id = gc.route_id
  )
  group by gc.route_id
  having count(*) > 1
),
rating_stats as (
  select
    route_id,
    count(*)                       as rating_count,
    round(avg(rating)::numeric, 2) as rating_avg
  from route_ratings
  group by route_id
),
completion_counts as (
  select
    marked.route_id,
    count(*) as completions_count
  from (
    select s.route_id, c.user_id
    from stop_completions c
    join route_stops s on s.id = c.stop_id
    group by s.route_id, c.user_id
    having count(*) = (
      select count(*) from route_stops s2 where s2.route_id = s.route_id
    )
  ) marked
  group by marked.route_id
),
started_counts as (
  select route_id, count(*) as started_count
  from route_events
  where event = 'started'
  group by route_id
)
select
  r.id                                  as route_id,
  r.city_id,
  r.slug,
  r.title,
  r.description,
  r.status,
  r.mode,
  r.version,
  r.is_featured,
  r.walk_minutes_total,
  r.published_at,
  r.created_at,
  coalesce(sc.stops_count, 0)           as stops_count,
  coalesce(sc.stay_minutes_total, 0)    as stay_minutes_total,
  coalesce(rs.rating_count, 0)          as rating_count,
  rs.rating_avg,
  coalesce(cc.completions_count, 0)     as completions_count,
  coalesce(st.started_count, 0)         as started_count,
  case when tg.route_id is not null then null else pt.primary_type_raw end as primary_type
from routes r
left join stop_counts sc on sc.route_id = r.id
left join rating_stats rs on rs.route_id = r.id
left join completion_counts cc on cc.route_id = r.id
left join started_counts st on st.route_id = r.id
left join primary_type pt on pt.route_id = r.id
left join top_groups tg on tg.route_id = r.id;

-- routes: hidden stays readable by URL (not listed anywhere); creators publish
drop policy routes_public_read on routes;
create policy routes_public_read on routes
  for select using (status in ('published', 'hidden') or author_id = auth.uid());

drop policy routes_author_insert on routes;
create policy routes_author_insert on routes
  for insert with check (author_id = auth.uid() and public.can_publish_routes());

drop policy routes_author_update on routes;
create policy routes_author_update on routes
  for update using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

-- route_stops: hidden routes stay reachable by URL
drop policy route_stops_public_read on route_stops;
create policy route_stops_public_read on route_stops
  for select using (
    exists (
      select 1 from routes r
      where r.id = route_id
        and (r.status in ('published', 'hidden') or r.author_id = auth.uid())
    )
  );

-- route_ratings: one per person; the author cannot rate their own route
alter table route_ratings enable row level security;
create policy ratings_self_read on route_ratings
  for select using (auth.uid() = user_id);

create policy ratings_insert_other on route_ratings
  for insert with check (
    auth.uid() = user_id
    and not exists (
      select 1 from routes r where r.id = route_id and r.author_id = auth.uid()
    )
  );

-- Re-rating replaces the value (still one row per person)
create policy ratings_update_own on route_ratings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- route_events: anyone may report progress; only admin reads raw events
alter table route_events enable row level security;
create policy events_insert_any on route_events
  for insert with check (true);

create policy events_admin_read on route_events
  for select using (public.is_admin());

-- place_reports: the admin queue reads all; users only their own
drop policy reports_read_own on place_reports;
create policy reports_read_own_or_admin on place_reports
  for select using (auth.uid() = user_id or public.is_admin());

-- Maximum 5 reports per user per day (v2 S8)
create or replace function public.enforce_report_daily_limit()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (
    select count(*) from place_reports
    where user_id = new.user_id and created_at >= date_trunc('day', now())
  ) >= 5 then
    raise exception 'report daily limit reached';
  end if;
  return new;
end $$;

drop trigger if exists reports_daily_limit on place_reports;
create trigger reports_daily_limit
  before insert on place_reports
  for each row execute function public.enforce_report_daily_limit();

-- profiles: a user may only change their display_name, never their role
revoke update on profiles from authenticated;
grant update (display_name) on profiles to authenticated;
