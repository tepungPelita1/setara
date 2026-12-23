begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(23);

select has_table('public', t, t || ' exists')
  from unnest(array['occupants','bill_categories','bills','obligations','payments',
                    'payment_details','payment_recipient','notifications','audit_log']) as t;

select col_type_is('public', 'bills', 'total_sen', 'bigint', 'is bigint');
select col_type_is('public', 'obligations', 'amount_sen', 'bigint', 'is bigint');
select col_type_is('public', 'payments', 'amount_sen', 'bigint', 'is bigint');
select col_type_is('public', 'bill_categories', 'default_amount_sen', 'bigint', 'is bigint');

select tests.create_occupant('ali') as ali \gset
select tests.create_occupant('abu') as abu \gset

select throws_ok(
  $$insert into public.occupants (id, username, full_name)
    select id, 'Ali', 'Ali Upper' from auth.users limit 1$$,
  '23514', null, 'uppercase username rejected');

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
values ('wifi', 'WiFi', 'fixed', 1, 15, 12000, 2);

select throws_ok(
  $$insert into public.bills (category_code, billing_month, billed_on, due_date)
    values ('wifi', '2026-11-02', '2026-11-02', '2026-11-15')$$,
  '23514', null, 'billing_month must be the 1st');

select throws_ok(
  $$insert into public.bills (category_code, billing_month, billed_on, due_date, total_sen)
    values ('wifi', '2026-11-01', '2026-11-01', '2026-11-15', 12000)$$,
  '23514', null, 'total set without share rejected');

select throws_ok(
  $$insert into public.bill_categories (code, name, kind, billing_day, due_day, sort_order)
    values ('sewa', 'Sewa Rumah', 'fixed', 1, 7, 1)$$,
  '23514', null, 'fixed category needs default amount');

insert into public.bills (id, category_code, billing_month, billed_on, due_date, total_sen, occupant_count, share_sen)
values ('00000000-0000-0000-0000-0000000000b1', 'wifi', '2026-11-01', '2026-11-01', '2026-11-15', 24005, 8, 3010);

select is((select surplus_sen from public.bills where id = '00000000-0000-0000-0000-0000000000b1'),
  75::bigint, 'surplus computed');

insert into public.obligations (id, bill_id, occupant_id, amount_sen)
values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', :'ali', 3010);

insert into public.payments (id, obligation_id, amount_sen, method, submitted_by)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1', 3010, 'self_reported', :'ali');

select throws_ok(
  $$insert into public.payments (obligation_id, amount_sen, method, submitted_by)
    values ('00000000-0000-0000-0000-0000000000c1', 3010, 'self_reported', (select id from public.occupants where username = 'ali'))$$,
  '23505', null, 'second active payment rejected');

update public.payments set voided_at = now(), voided_by = :'abu'
 where id = '00000000-0000-0000-0000-0000000000d1';

select lives_ok(
  $$insert into public.payments (obligation_id, amount_sen, method, submitted_by)
    values ('00000000-0000-0000-0000-0000000000c1', 3010, 'self_reported', (select id from public.occupants where username = 'ali'))$$,
  'new payment allowed after void');

insert into public.payment_recipient (id) values (true);
select throws_ok(
  $$insert into public.payment_recipient (id) values (false)$$,
  '23514', null, 'second recipient row rejected');

insert into public.audit_log (actor_id, action, entity, entity_id)
values (null, 'test.action', 'bills', '1');

select throws_ok($$update public.audit_log set action = 'x'$$, 'P0001', 'audit_log is append-only');
select throws_ok($$delete from public.audit_log$$, 'P0001', 'audit_log is append-only');

select * from finish();
rollback;
