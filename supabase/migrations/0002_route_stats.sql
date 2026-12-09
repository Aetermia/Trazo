-- route_stats view (SPEC sections 2.4, 2.5, 2.6, 2.7 and 5): aggregates per
-- route, consumed by listing filters and ordering. security_invoker so the
-- RLS of routes applies.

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
group_totals as (
  select s.route_id, count(*) as total
  from route_stops s
  group by s.route_id
),
group_counts as (
  select
    s.route_id,
    p.category_group,
    count(*) as n,
    gt.total
  from route_stops s
  join places p on p.id = s.place_id
  join group_totals gt on gt.route_id = s.route_id
  group by s.route_id, p.category_group, gt.total
),
primary_type as (
  select route_id, category_group as primary_type_raw
  from group_counts
  where n::float / total >= 0.7
),
rated_stops as (
  select
    c.stop_id,
    s.route_id,
    c.rating,
    c.user_id
  from stop_completions c
  join route_stops s on s.id = c.stop_id
),
rating_stats as (
  select
    route_id,
    count(rating)                  as rating_count,
    round(avg(rating)::numeric, 2) as rating_avg
  from rated_stops
  group by route_id
),
-- A user completed a route when they marked ALL its stops (SPEC 2.7)
completion_counts as (
  select
    marked.route_id,
    count(*) as completions_count
  from (
    select rs.route_id, rs.user_id
    from rated_stops rs
    group by rs.route_id, rs.user_id
    having count(*) = (
      select count(*) from route_stops s2 where s2.route_id = rs.route_id
    )
  ) marked
  group by marked.route_id
)
select
  r.id                                  as route_id,
  r.city_id,
  r.slug,
  r.title,
  r.description,
  r.status,
  r.walk_minutes_total,
  r.published_at,
  r.created_at,
  coalesce(sc.stops_count, 0)           as stops_count,
  coalesce(sc.stay_minutes_total, 0)    as stay_minutes_total,
  coalesce(rs.rating_count, 0)          as rating_count,
  rs.rating_avg,
  coalesce(cc.completions_count, 0)     as completions_count,
  pt.primary_type_raw                   as primary_type
from routes r
left join stop_counts sc on sc.route_id = r.id
left join rating_stats rs on rs.route_id = r.id
left join completion_counts cc on cc.route_id = r.id
left join primary_type pt on pt.route_id = r.id;
