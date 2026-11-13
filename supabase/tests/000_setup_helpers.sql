-- No begin/rollback on purpose: the tests.* helpers must persist for later test files.
create extension if not exists pgtap with schema extensions;
create schema if not exists tests;

grant usage on schema tests to anon, authenticated, service_role;

create or replace function tests.authenticate_as(p_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

create or replace function tests.authenticate_service()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  perform set_config('role', 'service_role', true);
end;
$$;

create or replace function tests.clear_authentication()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

grant execute on function tests.authenticate_as(uuid), tests.authenticate_service(), tests.clear_authentication()
  to anon, authenticated, service_role;

create or replace function tests.create_occupant(
  p_username text,
  p_is_admin boolean default false,
  p_is_active boolean default true
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, aud, role, instance_id)
  values (v_id, p_username || '@setara.internal', 'authenticated', 'authenticated',
          '00000000-0000-0000-0000-000000000000');
  insert into public.occupants (id, username, full_name, is_admin, is_active)
  values (v_id, p_username, initcap(p_username), p_is_admin, p_is_active);
  return v_id;
end;
$$;

grant execute on function tests.create_occupant(text, boolean, boolean) to anon, authenticated, service_role;

select plan(1);
select pass('test helpers loaded');
select * from finish();
