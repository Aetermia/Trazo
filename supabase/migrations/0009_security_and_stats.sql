-- Review fixes (security + public stats). Every change here closes a hole
-- found in the project review; nothing widens access.

-- 1. Profiles: a user may only update their own display_name. The old
--    `for all` policy let a user delete their profile and re-insert it with
--    role = 'admin' (privilege escalation). Profiles are created by the
--    handle_new_user trigger (security definer), so no insert/delete policy
--    is needed for end users.
drop policy if exists profiles_self_write on profiles;
create policy profiles_self_update on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
revoke insert, delete on profiles from anon, authenticated;

-- 2. Ratings: only someone who completed every stop of a public route may
--    rate it, never its author (insert and update alike).
create or replace function public.has_completed_route(target_route_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from route_stops where route_id = target_route_id)
    and not exists (
      select 1 from route_stops s
      where s.route_id = target_route_id
        and not exists (
          select 1 from stop_completions c
          where c.stop_id = s.id and c.user_id = auth.uid()
        )
    )
$$;

create or replace function public.can_rate_route(target_route_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from routes r
    where r.id = target_route_id
      and r.status in ('published', 'hidden')
      and r.author_id <> auth.uid()
  ) and public.has_completed_route(target_route_id)
$$;

drop policy if exists ratings_insert_other on route_ratings;
create policy ratings_insert_other on route_ratings
  for insert with check (auth.uid() = user_id and public.can_rate_route(route_id));

drop policy if exists ratings_update_own on route_ratings;
create policy ratings_update_own on route_ratings
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.can_rate_route(route_id));

-- 3. Events: no direct inserts. A definer function records them with the
--    caller's real user id, only for public routes, deduplicated per user and
--    day, and with a global cap per route and minute against anonymous spam.
drop policy if exists events_insert_any on route_events;
revoke insert, update, delete on route_events from anon, authenticated;

create or replace function public.log_route_event(target_route_id uuid, kind public.route_event_kind)
returns void
language plpgsql volatile security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if not exists (
    select 1 from routes where id = target_route_id and status in ('published', 'hidden')
  ) then
    return;
  end if;
  if kind = 'completed' and (uid is null or not public.has_completed_route(target_route_id)) then
    return;
  end if;
  if uid is not null and exists (
    select 1 from route_events
    where route_id = target_route_id and user_id = uid and event = kind
      and created_at >= date_trunc('day', now())
  ) then
    return;
  end if;
  if (
    select count(*) from route_events
    where route_id = target_route_id and event = kind
      and created_at >= now() - interval '1 minute'
  ) >= 30 then
    return;
  end if;
  insert into route_events (route_id, user_id, event) values (target_route_id, uid, kind);
end $$;

revoke execute on function public.log_route_event(uuid, public.route_event_kind) from public;
grant execute on function public.log_route_event(uuid, public.route_event_kind) to anon, authenticated;

-- 4. Routes: only admins feature routes or bring back a hidden one, and only
--    creators/admins publish. Writes without a user (migrations, seeds,
--    service role) are trusted and skip the check.
create or replace function public.guard_route_changes()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.is_featured or new.status <> 'draft' then
      raise exception 'new routes start as non-featured drafts';
    end if;
    return new;
  end if;
  if new.is_featured is distinct from old.is_featured then
    raise exception 'only admins can feature routes';
  end if;
  if old.status = 'hidden' and new.status <> 'hidden' then
    raise exception 'route hidden by an admin';
  end if;
  if new.status = 'published' and old.status <> 'published' and not public.can_publish_routes() then
    raise exception 'only creators can publish';
  end if;
  return new;
end $$;

drop trigger if exists routes_guard_changes on routes;
create trigger routes_guard_changes
  before insert or update on routes
  for each row execute function public.guard_route_changes();

-- 5. Public counters. route_stats is security_invoker, so its aggregates of
--    route_ratings / stop_completions / route_events (all per-user RLS) were
--    always 0 for visitors. This definer view exposes only per-route counts,
--    never rows, the same pattern as place_report_counts.
create or replace view route_public_counts as
with rating_stats as (
  select route_id, count(*) as rating_count, round(avg(rating)::numeric, 2) as rating_avg
  from route_ratings
  group by route_id
),
completion_counts as (
  select marked.route_id, count(*) as completions_count
  from (
    select s.route_id, c.user_id
    from stop_completions c
    join route_stops s on s.id = c.stop_id
    group by s.route_id, c.user_id
    having count(*) = (select count(*) from route_stops s2 where s2.route_id = s.route_id)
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
  r.id as route_id,
  coalesce(rs.rating_count, 0)      as rating_count,
  rs.rating_avg,
  coalesce(cc.completions_count, 0) as completions_count,
  coalesce(st.started_count, 0)     as started_count
from routes r
left join rating_stats rs on rs.route_id = r.id
left join completion_counts cc on cc.route_id = r.id
left join started_counts st on st.route_id = r.id
where r.status in ('published', 'hidden');

grant select on route_public_counts to anon, authenticated;

drop view if exists route_stats;
create view route_stats
with (security_invoker = true) as
with stop_counts as (
  select s.route_id, count(*) as stops_count, coalesce(sum(s.stay_minutes), 0) as stay_minutes_total
  from route_stops s
  group by s.route_id
),
group_counts as (
  select s.route_id, p.category_group, count(*) as n
  from route_stops s
  join places p on p.id = s.place_id
  group by s.route_id, p.category_group
),
primary_type as (
  select distinct on (route_id) route_id, category_group as primary_type_raw
  from group_counts
  order by route_id, n desc
),
top_groups as (
  select gc.route_id
  from group_counts gc
  where gc.n = (select max(g2.n) from group_counts g2 where g2.route_id = gc.route_id)
  group by gc.route_id
  having count(*) > 1
)
select
  r.id                               as route_id,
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
  coalesce(sc.stops_count, 0)        as stops_count,
  coalesce(sc.stay_minutes_total, 0) as stay_minutes_total,
  coalesce(pc.rating_count, 0)       as rating_count,
  pc.rating_avg,
  coalesce(pc.completions_count, 0)  as completions_count,
  coalesce(pc.started_count, 0)      as started_count,
  case when tg.route_id is not null then null else pt.primary_type_raw end as primary_type
from routes r
left join stop_counts sc on sc.route_id = r.id
left join route_public_counts pc on pc.route_id = r.id
left join primary_type pt on pt.route_id = r.id
left join top_groups tg on tg.route_id = r.id;

grant select on route_stats to anon, authenticated;

-- 6. Atomic stop replacement for the editor. The old path deleted every stop
--    and re-inserted them in separate requests: editing a published route
--    erased everyone's completions (cascade) and a failed insert left the
--    route empty. This keeps stops whose place stays (and their completions),
--    updates order/times, and runs in one transaction. Security invoker: RLS
--    of route_stops still decides who may write.
create or replace function public.replace_route_stops(
  target_route_id uuid,
  new_stops jsonb,
  travel_minutes double precision
)
returns void
language plpgsql security invoker set search_path = public
as $$
begin
  delete from route_stops
  where route_id = target_route_id
    and place_id not in (
      select (item ->> 'place_id')::uuid from jsonb_array_elements(new_stops) item
    );

  insert into route_stops (route_id, place_id, position, stay_minutes, note, leg_mode)
  select
    target_route_id,
    (item ->> 'place_id')::uuid,
    (item ->> 'position')::int,
    (item ->> 'stay_minutes')::int,
    nullif(item ->> 'note', ''),
    coalesce(item ->> 'leg_mode', 'walk')::leg_mode
  from jsonb_array_elements(new_stops) item
  on conflict (route_id, place_id) do update set
    position = excluded.position,
    stay_minutes = excluded.stay_minutes,
    note = excluded.note,
    leg_mode = excluded.leg_mode;

  update routes set walk_minutes_total = travel_minutes, updated_at = now()
  where id = target_route_id;
end $$;

revoke execute on function public.replace_route_stops(uuid, jsonb, double precision) from public, anon;
grant execute on function public.replace_route_stops(uuid, jsonb, double precision) to authenticated;
