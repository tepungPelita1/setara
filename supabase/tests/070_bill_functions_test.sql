begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(29);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');
insert into ids select 'old', tests.create_occupant('old', false, false);

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order) values
  ('sewa', 'Sewa Rumah', 'fixed', 1, 7, 120000, 1),
  ('wifi', 'WiFi', 'fixed', 1, 15, 12000, 2),
  ('air', 'Air', 'variable', 10, 20, null, 3),
  ('elektrik', 'Elektrik', 'variable', 10, 20, null, 4);

create function tests.id(p text) returns uuid language sql stable as $$ select v from ids where k = p $$;
grant execute on function tests.id(text) to authenticated;

select tests.authenticate_as(tests.id('amin'));
insert into ids select 'sewa', public.create_bill_now('sewa');
select is((select total_sen from public.bills where id = tests.id('sewa')), 120000::bigint, 'sewa total');
select is((select occupant_count from public.bills where id = tests.id('sewa')), 3, 'sewa occupant_count');
select is((select share_sen from public.bills where id = tests.id('sewa')), 40000::bigint, 'sewa share');
select is((select count(*) from public.obligations where bill_id = tests.id('sewa')), 3::bigint, '3 obligations');
select is((select count(*) from public.obligations where bill_id = tests.id('sewa') and occupant_id = tests.id('old')), 0::bigint, 'none for inactive');
select tests.clear_authentication();
select is((select count(*) from public.notifications where bill_id = tests.id('sewa') and kind = 'new_bill'), 3::bigint, '3 new_bill notifications');
select tests.authenticate_as(tests.id('amin'));
select is(public.create_bill_now('sewa'), tests.id('sewa'), 'idempotent id');
select is((select count(*) from public.bills where category_code = 'sewa'), 1::bigint, 'still one bill');

insert into ids select 'air', public.create_bill_now('air');
select is((select total_sen from public.bills where id = tests.id('air')), null, 'air placeholder');
select is((select count(*) from public.obligations where bill_id = tests.id('air')), 0::bigint, 'air no obligations');
select is((select array_agg(occupant_id) from public.notifications where bill_id = tests.id('air') and kind = 'bill_needs_amount'),
  array[tests.id('amin')], 'bill_needs_amount to amin only');

select lives_ok(format('select public.set_bill_amount(%L, 24005)', tests.id('air')), 'set amount');
select is((select share_sen from public.bills where id = tests.id('air')), 8010::bigint, 'air share');
select is((select surplus_sen from public.bills where id = tests.id('air')), 25::bigint, 'air surplus');
select is((select count(*) from public.audit_log where action = 'bill.amount_set' and entity_id = tests.id('air')::text), 1::bigint, 'amount audit');

select is((select occupant_count from public.bills where id = tests.id('air')), (select count(*)::int from public.obligations where bill_id = tests.id('air')), 'occupant_count matches obligation rows');

select throws_ok($$select public.create_bill_now('sewa', (date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur') - interval '1 month')::date)$$,
  'P0001', 'SETARA_INVALID_MONTH', 'past month rejected');
select throws_ok(format('select public.set_bill_amount(%L, 0)', tests.id('air')), 'P0001', 'SETARA_INVALID_AMOUNT', 'zero amount');
select throws_ok(format($$select public.set_bill_statement(%L, %L)$$, tests.id('air'), tests.id('sewa')::text || '/s.pdf'),
  'P0001', 'SETARA_FILE_MISSING', 'statement missing');
select throws_ok(format('select public.set_bill_due_date(%L, (select billed_on - 1 from public.bills where id = %L))', tests.id('sewa'), tests.id('sewa')),
  'P0001', 'SETARA_INVALID_DATE', 'due before billed');

select throws_ok($$select public.update_category('air', 10, 20, 5000)$$, 'P0001', 'SETARA_INVALID_AMOUNT', 'variable category rejects default amount');
select lives_ok($$select public.update_category('wifi', 2, 16, 13000)$$, 'update fixed category');

-- locked bill (as postgres)
select tests.clear_authentication();
update public.bills set locked_at = now() where id = tests.id('air');
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format('select public.set_bill_amount(%L, 5000)', tests.id('air')), 'P0001', 'SETARA_BILL_LOCKED', 'locked bill');

select tests.authenticate_as(tests.id('ali'));
select throws_ok($$select public.create_bill_now('wifi')$$, 'P0001', 'SETARA_NOT_ADMIN', 'non-admin rejected');

-- guard: paid bill (unlocked) cannot be rebuilt
select tests.clear_authentication();
update public.bills set locked_at = null where id = tests.id('air');
insert into public.payments (obligation_id, amount_sen, method, submitted_by)
  select id, amount_sen, 'admin_recorded', occupant_id from public.obligations
   where bill_id = tests.id('air') limit 1;
select throws_ok(format('select private.create_obligations(%L, 1000)', tests.id('air')), 'P0001', 'SETARA_BILL_LOCKED', 'payment blocks rebuild');
select is((select count(*) from public.obligations where bill_id = tests.id('air')), 3::bigint, 'obligations unchanged');
select is((select count(*) from public.payments), 1::bigint, 'payment unchanged');
delete from public.payments;
update public.bills set locked_at = now() where id = tests.id('air');
select throws_ok(format('select private.create_obligations(%L, 1000)', tests.id('air')), 'P0001', 'SETARA_BILL_LOCKED', 'locked blocks rebuild');
update public.bills set locked_at = null where id = tests.id('air');

-- Review Focus 1: no active occupants at all
select tests.clear_authentication();
update public.occupants set is_active = false;
select throws_ok(format('select private.create_obligations(%L, 1000)', tests.id('air')), 'P0001', 'SETARA_NO_OCCUPANTS', 'no occupants');

select * from finish();
rollback;
