-- SPEC v2 T4 (S1, S8): admin tooling. The admin panel needs to read every
-- route (including drafts), every profile, and assign roles.
create policy routes_admin_read on routes
  for select using (public.is_admin());

create policy profiles_admin_read on profiles
  for select using (public.is_admin());

-- Roles are granted through a definer function: authenticated keeps the
-- column-level grant (display_name only) and cannot update role directly.
create or replace function public.set_user_role(target_user_id uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'only admins can assign roles';
  end if;
  update profiles set role = new_role where id = target_user_id;
end $$;

revoke execute on function public.set_user_role(uuid, public.user_role) from public, anon;
grant execute on function public.set_user_role(uuid, public.user_role) to authenticated;

-- Emails live in auth.users (not exposed by PostgREST); this definer function
-- joins them for the admin role list. RLS does not apply to views, so the
-- admin check lives in the WHERE clause.
create or replace function public.admin_profiles()
returns table (id uuid, role public.user_role, email text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.role, u.email::text
  from profiles p
  join auth.users u on u.id = p.id
  where public.is_admin();
$$;

revoke execute on function public.admin_profiles() from public, anon;
grant execute on function public.admin_profiles() to authenticated;
