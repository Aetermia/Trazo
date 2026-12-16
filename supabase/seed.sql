-- Test data for local verification and RLS tests.
-- Inserts here run with the migration runner role (bypasses RLS by design).

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, phone_change_token, phone_change, phone, phone_confirmed_at, is_sso_user)
values
  ('00000000000000000000000000000000',
   'a0000000-0000-0000-0000-00000000000a',
   'authenticated', 'authenticated', 'autor@test.local', crypt('password123', gen_salt('bf', 10)), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Autor de Prueba"}',
   '', '', '', '', '', '', '', null, null, false),
  ('00000000000000000000000000000000',
   'e0000000-0000-0000-0000-00000000000e',
   'authenticated', 'authenticated', 'otro@test.local', crypt('password123', gen_salt('bf', 10)), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Otra Usuaria"}',
   '', '', '', '', '', '', '', null, null, false)
on conflict (id) do nothing;

-- Roles de prueba: autor es creador, otro es admin, d es usuaria común (v2 S1)
update profiles set role = 'creator' where id = 'a0000000-0000-0000-0000-00000000000a';
update profiles set role = 'admin' where id = 'e0000000-0000-0000-0000-00000000000e';
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, phone_change_token, phone_change, phone, phone_confirmed_at, is_sso_user)
values
  ('00000000000000000000000000000000',
   'd0000000-0000-0000-0000-00000000000d',
   'authenticated', 'authenticated', 'usuaria@test.local', crypt('password123', gen_salt('bf', 10)), now(), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Usuaria Comun"}',
   '', '', '', '', '', '', '', null, null, false)
on conflict (id) do nothing;

insert into profiles (id, display_name)
values ('a0000000-0000-0000-0000-00000000000a', 'Autor de Prueba')
on conflict (id) do update set display_name = excluded.display_name;

insert into profiles (id, display_name)
values ('e0000000-0000-0000-0000-00000000000e', 'Otra Usuaria')
on conflict (id) do update set display_name = excluded.display_name;

insert into cities (slug, name, center_lat, center_lng)
values ('tandil', 'Tandil', -37.3217, -59.1386);

insert into places (id, city_id, osm_id, name, lat, lng, osm_category, category_group) values
  ('00000000-0000-0000-0000-000000000001', (select id from cities where slug='tandil'), 'node/1', 'Plaza Independencia', -37.3222, -59.1370, 'leisure=park', 'green'),
  ('00000000-0000-0000-0000-000000000002', (select id from cities where slug='tandil'), 'node/2', 'Parque Independencia', -37.3239, -59.1388, 'leisure=park', 'green'),
  ('00000000-0000-0000-0000-000000000003', (select id from cities where slug='tandil'), 'node/3', 'Café del Acquido', -37.3212, -59.1355, 'amenity=cafe', 'food'),
  ('00000000-0000-0000-0000-000000000004', (select id from cities where slug='tandil'), 'node/4', 'Museo de Bellas Artes', -37.3199, -59.1360, 'tourism=museum', 'culture'),
  ('00000000-0000-0000-0000-000000000005', (select id from cities where slug='tandil'), 'node/5', 'Cerro El Centinela', -37.2946, -59.1531, 'tourism=viewpoint', 'viewpoint'),
  ('00000000-0000-0000-0000-000000000006', (select id from cities where slug='tandil'), 'node/6', 'Iglesia Parroquial', -37.3226, -59.1354, 'amenity=place_of_worship', 'culture'),
  ('00000000-0000-0000-0000-000000000007', (select id from cities where slug='tandil'), 'node/7', 'Plaza Martín Rodríguez', -37.3246, -59.1346, 'leisure=park', 'green');

insert into routes (id, city_id, author_id, slug, title, description, status, is_featured, walk_minutes_total, published_at) values
  ('b0000000-0000-0000-0000-00000000000b',
   (select id from cities where slug='tandil'),
   'a0000000-0000-0000-0000-00000000000a',
   'espacios-verdes-de-tandil',
   'Espacios verdes de Tandil',
   'Cinco paradas entre plazas y parques del centro tandilense.',
   'published', true, 42, now());

insert into route_stops (route_id, place_id, position, stay_minutes) values
  ('b0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000001', 1, 20),
  ('b0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000002', 2, 30),
  ('b0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000003', 3, 25),
  ('b0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000004', 4, 40),
  ('b0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000007', 5, 15);

insert into routes (id, city_id, author_id, slug, title, description, status) values
  ('c0000000-0000-0000-0000-00000000000c',
   (select id from cities where slug='tandil'),
   'a0000000-0000-0000-0000-00000000000a',
   'borrador-de-prueba',
   'Borrador de prueba',
   'Ruta en borrador para verificar privacidad con RLS.',
   'draft');

insert into route_stops (route_id, place_id, position, stay_minutes) values
  ('c0000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000005', 1, 30),
  ('c0000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000006', 2, 15);

-- The profiles trigger also fires from auth.users inserts; guard against dupes
-- is not needed because handle_new_user uses a plain insert: seed deletes first.
