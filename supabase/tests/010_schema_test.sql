begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(4);

select has_schema('private');
select has_extension('pg_cron');
select ok(not has_schema_privilege('authenticated', 'private', 'usage'), 'authenticated cannot use private');
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon cannot use private');

select * from finish();
rollback;
