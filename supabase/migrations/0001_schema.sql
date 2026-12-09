-- Trazo schema (SPEC section 5)

create type route_status    as enum ('draft', 'published');
create type category_group  as enum ('green','food','culture','sport','viewpoint','heritage','other');
create type report_reason   as enum ('closed','moved','wrong_info','other');

create table cities (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  center_lat double precision not null,
  center_lng double precision not null
);

create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  created_at   timestamptz not null default now()
);

create table places (
  id             uuid primary key default gen_random_uuid(),
  city_id        uuid not null references cities(id),
  osm_id         text unique,
  name           text not null,
  lat            double precision not null check (lat between -90 and 90),
  lng            double precision not null check (lng between -180 and 180),
  osm_category   text not null,
  category_group category_group not null,
  address        text,
  opening_hours  text,
  is_active      boolean not null default true,
  updated_at     timestamptz not null default now()
);

create table routes (
  id                 uuid primary key default gen_random_uuid(),
  city_id            uuid not null references cities(id),
  author_id          uuid not null references profiles(id),
  slug               text not null,
  title              text not null check (char_length(title) between 5 and 80),
  description        text check (char_length(description) <= 1500),
  status             route_status not null default 'draft',
  walk_minutes_total double precision,
  published_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (city_id, slug)
);

create table route_stops (
  id           uuid primary key default gen_random_uuid(),
  route_id     uuid not null references routes(id) on delete cascade,
  place_id     uuid not null references places(id),
  position     int  not null check (position > 0),
  stay_minutes int  not null check (stay_minutes between 5 and 480),
  note         text check (char_length(note) <= 1000),
  unique (route_id, place_id),
  unique (route_id, position) deferrable initially deferred
);

create table stop_completions (
  user_id      uuid not null references profiles(id) on delete cascade,
  stop_id      uuid not null references route_stops(id) on delete cascade,
  rating       smallint check (rating between 1 and 5),
  completed_at timestamptz not null default now(),
  primary key (user_id, stop_id)
);

create table place_reports (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references places(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  reason     report_reason not null,
  comment    text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

create index routes_city_status_idx on routes (city_id, status);
create index route_stops_route_position_idx on route_stops (route_id, position);
create index places_city_group_idx on places (city_id, category_group);
create index stop_completions_stop_idx on stop_completions (stop_id);
