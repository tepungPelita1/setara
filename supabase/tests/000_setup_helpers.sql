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

select plan(1);
select pass('test helpers loaded');
select * from finish();
