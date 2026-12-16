-- Replanteo v2 (SPEC v2 sections 2 and 5): modes, versions, roles, ratings
-- and events. Split from 0007 because the new enum value 'hidden' cannot be
-- used in the same transaction that adds it.

alter type route_status add value if not exists 'hidden' after 'draft';

create type route_mode as enum ('walk', 'drive', 'mixed');
create type leg_mode as enum ('walk', 'drive');
create type user_role as enum ('user', 'creator', 'admin');
create type route_event_kind as enum ('started', 'completed', 'shared');

alter table routes add column if not exists mode route_mode not null default 'walk';
alter table routes add column if not exists version int not null default 1;
alter table routes add column if not exists is_featured boolean not null default false;
alter table route_stops add column if not exists leg_mode leg_mode not null default 'walk';
alter table places add column if not exists manually_corrected boolean not null default false;
alter table profiles add column if not exists role user_role not null default 'user';

-- One rating per person and route (v2). Migrates the per-stop ratings of v1.
create table if not exists route_ratings (
  route_id uuid not null references routes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  route_version int not null,
  rating smallint not null check (rating between 1 and 5),
  would_recommend boolean,
  created_at timestamptz not null default now(),
  primary key (route_id, user_id)
);

insert into route_ratings (route_id, user_id, route_version, rating, created_at)
select distinct on (s.route_id, c.user_id)
  s.route_id, c.user_id, r.version, c.rating, c.completed_at
from stop_completions c
join route_stops s on s.id = c.stop_id
join routes r on r.id = s.route_id
where c.rating is not null
on conflict (route_id, user_id) do nothing;

-- The v1 view reads stop_completions.rating; 0007 recreates it from route_ratings.
drop view if exists route_stats;

alter table stop_completions drop column if exists rating;

create table if not exists route_events (
  id bigint generated always as identity primary key,
  route_id uuid not null references routes(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  event route_event_kind not null,
  created_at timestamptz not null default now()
);

create index if not exists route_events_route_event_idx on route_events (route_id, event);
create index if not exists route_ratings_route_idx on route_ratings (route_id);
