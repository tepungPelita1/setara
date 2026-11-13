begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(29);

-- Fixture
create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');
insert into ids select 'old', tests.create_occupant('old', false, false);

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
values ('rls_test', 'RLS Test', 'fixed', 1, 10, 3000, 99);
insert into ids select 'bill', gen_random_uuid();
insert into public.bills (id, category_code, billing_month, billed_on, due_date, total_sen, occupant_count, share_sen)
select v, 'rls_test', date '2026-11-01', date '2026-11-01', date '2026-11-10', 3000, 2, 1500
from ids where k = 'bill';
insert into ids select 'ob_ali', gen_random_uuid();
insert into ids select 'ob_abu', gen_random_uuid();
insert into public.obligations (id, bill_id, occupant_id, amount_sen)
select (select v from ids where k = 'ob_ali'), (select v from ids where k = 'bill'), (select v from ids where k = 'ali'), 1500;
insert into public.obligations (id, bill_id, occupant_id, amount_sen)
select (select v from ids where k = 'ob_abu'), (select v from ids where k = 'bill'), (select v from ids where k = 'abu'), 1500;
insert into ids select 'pay', gen_random_uuid();
insert into public.payments (id, obligation_id, amount_sen, method, submitted_by)
select (select v from ids where k = 'pay'), (select v from ids where k = 'ob_ali'), 1500, 'self_reported', (select v from ids where k = 'ali');
insert into public.payment_details (payment_id, receipt_path)
select v, 'x/receipt.jpg' from ids where k = 'pay';
insert into public.notifications (occupant_id, kind, bill_id)
select (select v from ids where k = 'ali'), 'new_bill', (select v from ids where k = 'bill');
insert into public.audit_log (actor_id, action, entity, entity_id)
select v, 'test', 'bill', 'x' from ids where k = 'amin';

create function tests.call_require_admin() returns uuid
language sql security definer set search_path = '' as $$ select private.require_admin() $$;
create function tests.call_require_occupant() returns uuid
language sql security definer set search_path = '' as $$ select private.require_occupant() $$;
grant execute on function tests.call_require_admin(), tests.call_require_occupant() to authenticated;

-- As ali
select tests.authenticate_as((select v from ids where k = 'ali'));
select is((select count(*) from public.bills), 1::bigint, 'ali sees bills');
select is((select count(*) from public.occupants), 4::bigint, 'ali sees all occupants incl. inactive');
select is((select count(*) from public.payment_details), 1::bigint, 'ali sees own payment_details');
select is((select count(*) from public.obligation_status), 2::bigint, 'ali sees everyone''s obligation status');
select is((select count(*) from public.bill_summary), 1::bigint, 'ali sees bill_summary');
select is((select count(*) from public.notifications), 1::bigint, 'ali sees own notification');
select is((select public.is_active_occupant()), true, 'ali is active occupant');
select is((select public.is_admin()), false, 'ali is not admin');
select throws_ok(
  format($$insert into public.payments(obligation_id, amount_sen, method, submitted_by) values (%L, 1, 'self_reported', %L)$$,
    (select v from ids where k = 'ob_abu'), (select v from ids where k = 'ali')),
  '42501', null, 'ali cannot insert payments');
select throws_ok($$update public.bills set total_sen = 1$$, '42501', null, 'ali cannot update bills');
select throws_ok($$delete from public.obligations$$, '42501', null, 'ali cannot delete obligations');
select throws_ok($$select tests.call_require_admin()$$, 'P0001', 'SETARA_NOT_ADMIN', 'require_admin rejects non-admin');
select lives_ok($$select tests.call_require_occupant()$$, 'require_occupant accepts active occupant');

-- As abu
select tests.authenticate_as((select v from ids where k = 'abu'));
select is((select count(*) from public.payment_details), 0::bigint, 'abu cannot see ali payment_details');
select is((select count(*) from public.notifications), 0::bigint, 'abu sees no notifications');
select is((select count(*) from public.audit_log), 0::bigint, 'abu sees no audit_log');

-- As amin
select tests.authenticate_as((select v from ids where k = 'amin'));
select is((select count(*) from public.payment_details), 1::bigint, 'admin sees payment_details');
select is((select count(*) from public.audit_log), 1::bigint, 'admin sees audit_log');

-- As old (inactive)
select tests.authenticate_as((select v from ids where k = 'old'));
select is((select count(*) from public.bills), 0::bigint, 'inactive sees no bills');
select is((select count(*) from public.obligation_status) + (select count(*) from public.bill_summary),
  0::bigint, 'inactive sees no views rows');

-- As anon
select tests.clear_authentication();
set local role anon;
select throws_ok($$select * from public.bills$$, '42501', null, 'anon cannot select bills');
select throws_ok($$select public.is_admin()$$, '42501', null, 'anon cannot call is_admin');
reset role;
select tests.clear_authentication();
select is((select public.is_admin()), false, 'is_admin false with no session');

-- Default privileges: new objects are not exposed to client roles
create function public.dummy_fn() returns int language sql as $$ select 1 $$;
create table public.dummy_tbl (id int);
select ok(not has_function_privilege('anon', 'public.dummy_fn()', 'execute'), 'new function not executable by anon');
select ok(not has_function_privilege('authenticated', 'public.dummy_fn()', 'execute'), 'new function not executable by authenticated');
select ok(not has_table_privilege('anon', 'public.dummy_tbl', 'select'), 'new table not selectable by anon');
select ok(not has_table_privilege('authenticated', 'public.dummy_tbl', 'select'), 'new table not selectable by authenticated');
select ok(not has_sequence_privilege('anon', 'public.audit_log_id_seq', 'usage'), 'anon has no usage on sequence');
select ok(not has_sequence_privilege('authenticated', 'public.audit_log_id_seq', 'usage'), 'authenticated has no usage on sequence');

select * from finish();
rollback;
