-- RLS on every table (SPEC sections 5 and 10)

alter table cities           enable row level security;
alter table profiles         enable row level security;
alter table places           enable row level security;
alter table routes           enable row level security;
alter table route_stops      enable row level security;
alter table stop_completions enable row level security;
alter table place_reports    enable row level security;

-- cities, places: public read; writes only via service role (no policy grants them)
create policy cities_public_read on cities
  for select using (true);

create policy places_public_read on places
  for select using (true);

-- profiles: public read of display_name; each user edits only their row
create policy profiles_public_read on profiles
  for select using (true);

create policy profiles_self_write on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- routes: public read of published; author does everything on their own
create policy routes_public_read on routes
  for select using (status = 'published' or author_id = auth.uid());

create policy routes_author_insert on routes
  for insert with check (author_id = auth.uid());

create policy routes_author_update on routes
  for update using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy routes_author_delete on routes
  for delete using (author_id = auth.uid());

-- route_stops: readable when the route is published; writes by the route author
create policy route_stops_public_read on route_stops
  for select using (
    exists (
      select 1 from routes r
      where r.id = route_id
        and (r.status = 'published' or r.author_id = auth.uid())
    )
  );

create policy route_stops_author_write on route_stops
  for all using (
    exists (
      select 1 from routes r
      where r.id = route_id and r.author_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from routes r
      where r.id = route_id and r.author_id = auth.uid()
    )
  );

-- stop_completions: strictly per-user
create policy completions_self on stop_completions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- place_reports: authenticated insert; user reads only their own
create policy reports_insert_own on place_reports
  for insert with check (auth.uid() = user_id);

create policy reports_read_own on place_reports
  for select using (auth.uid() = user_id);
