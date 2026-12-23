begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(17);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');
insert into ids select 'old', tests.create_occupant('old', false, false);
insert into ids select 'bill', gen_random_uuid();

insert into storage.objects (bucket_id, name, owner, owner_id)
select 'receipts', v || '/a.png', v, v::text from ids where k = 'ali';
insert into storage.objects (bucket_id, name, owner, owner_id)
select 'receipts', v || '/old.png', v, v::text from ids where k = 'old';
insert into storage.objects (bucket_id, name)
select 'bill-statements', v || '/s.pdf' from ids where k = 'bill';

select results_eq(
  $$select id, public from storage.buckets where id in ('receipts','bill-statements','house-assets') order by id$$,
  $$values ('bill-statements'::text, false), ('house-assets', false), ('receipts', false)$$,
  'three private buckets');
select results_eq(
  $$select id, file_size_limit from storage.buckets where id in ('receipts','bill-statements','house-assets') order by id$$,
  $$values ('bill-statements'::text, 10485760::bigint), ('house-assets', 2097152), ('receipts', 5242880)$$,
  'size limits');

-- As abu
select tests.authenticate_as((select v from ids where k = 'abu'));
select is((select count(*) from storage.objects where bucket_id = 'receipts'), 0::bigint, 'abu cannot read ali receipts');
select is((select count(*) from storage.objects where bucket_id = 'bill-statements'), 1::bigint, 'abu reads bill statements');
select throws_ok(
  format($$insert into storage.objects (bucket_id, name) values ('receipts', %L)$$, (select v from ids where k = 'ali') || '/x.png'),
  '42501', null, 'abu cannot upload into ali folder');
select lives_ok(
  format($$insert into storage.objects (bucket_id, name) values ('receipts', %L)$$, (select v from ids where k = 'abu') || '/x.png'),
  'abu uploads into own folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('house-assets', 'recipient/qr-1.png')$$,
  '42501', null, 'abu cannot upload house assets');
select is_empty(
  $$update storage.objects set name = name || 'z' where bucket_id = 'receipts' returning 1$$,
  'abu cannot update objects (no update policy, zero rows)');

-- As ali
select tests.authenticate_as((select v from ids where k = 'ali'));
select is((select count(*) from storage.objects where bucket_id = 'receipts'), 1::bigint, 'ali reads own receipt');
select throws_ok(
  format($$insert into storage.objects (bucket_id, name) values ('bill-statements', %L)$$, (select v from ids where k = 'bill') || '/t.pdf'),
  '42501', null, 'ali cannot upload bill statements');

-- As amin
select tests.authenticate_as((select v from ids where k = 'amin'));
select is((select count(*) from storage.objects where bucket_id = 'receipts' and name like (select v::text from ids where k = 'ali') || '/%'),
  1::bigint, 'admin reads ali receipt');
select lives_ok(
  format($$insert into storage.objects (bucket_id, name) values ('receipts', %L)$$, (select v from ids where k = 'ali') || '/y.png'),
  'admin uploads into any receipts folder');
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('house-assets', 'recipient/qr-1.png')$$,
  'admin uploads house assets');

-- As old (inactive), who owns a receipt in own folder
select tests.authenticate_as((select v from ids where k = 'old'));
select is((select count(*) from storage.objects where bucket_id = 'receipts'), 0::bigint, 'deactivated occupant reads nothing');

-- As anon
select tests.clear_authentication();
set local role anon;
select is((select count(*) from storage.objects where bucket_id in ('receipts','bill-statements','house-assets')),
  0::bigint, 'anon sees no objects');
reset role;

-- object_exists (postgres)
select ok(private.object_exists('receipts', (select v from ids where k = 'ali') || '/a.png'), 'object_exists true');
select ok(not private.object_exists('receipts', (select v from ids where k = 'ali') || '/nope.png'), 'object_exists false');

select * from finish();
rollback;
