begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(14);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');

create function tests.id(p text) returns uuid language sql stable as $$ select v from ids where k = p $$;
grant execute on function tests.id(text) to authenticated, service_role;

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
values ('tnb', 'Elektrik', 'variable', 1, 14, null, 1);

-- new_bill refresh on re-amount
select tests.authenticate_as(tests.id('amin'));
insert into ids select 'bill', public.create_bill_now('tnb');
select lives_ok(format('select public.set_bill_amount(%L, 30000)', tests.id('bill')), 'first amount');
select tests.clear_authentication();
select is((select (payload->>'amount_sen')::bigint from public.notifications
            where occupant_id = tests.id('ali') and kind = 'new_bill'), 10000::bigint, 'first payload amount');
update public.notifications set read_at = now() where kind = 'new_bill';

select tests.authenticate_as(tests.id('amin'));
select lives_ok(format('select public.set_occupant_active(%L, false)', tests.id('abu')), 'deactivate abu');
select lives_ok(format($$select public.set_bill_amount(%L, 40000, '2026-12-20')$$, tests.id('bill')), 'corrected amount');
select tests.clear_authentication();
select is((select count(*) from public.notifications where occupant_id = tests.id('ali') and kind = 'new_bill'),
  1::bigint, 'still one new_bill for ali');
select is((select (payload->>'amount_sen')::bigint from public.notifications
            where occupant_id = tests.id('ali') and kind = 'new_bill'), 20000::bigint, 'payload has corrected share');
select is((select payload->>'due_date' from public.notifications
            where occupant_id = tests.id('ali') and kind = 'new_bill'), '2026-12-20', 'payload has corrected due date');
select is((select read_at is null from public.notifications
            where occupant_id = tests.id('ali') and kind = 'new_bill'), true, 'refreshed notification is unread');
select is((select count(*) from public.notifications where occupant_id = tests.id('abu') and kind = 'new_bill'),
  0::bigint, 'deactivated abu loses stale new_bill');
select is((select count(*) from public.notifications where occupant_id = tests.id('amin') and kind = 'bill_needs_amount'),
  1::bigint, 'other notification kinds untouched');

-- svc_password_reset
insert into auth.sessions (id, user_id) select gen_random_uuid(), v from ids where k = 'ali';
update public.occupants set must_change_password = false where id = tests.id('ali');
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format('select public.svc_password_reset(%L, %L)', tests.id('amin'), tests.id('ali')), '42501');
select tests.authenticate_service();
select lives_ok(format('select public.svc_password_reset(%L, %L)', tests.id('amin'), tests.id('ali')), 'password reset');
select tests.clear_authentication();
select results_eq(
  format($$select o.must_change_password, (select count(*) from auth.sessions s where s.user_id = o.id)
             from public.occupants o where o.id = %L$$, tests.id('ali')),
  $$values (true, 0::bigint)$$, 'flag set and sessions deleted');
select is((select count(*) from public.audit_log where action = 'occupant.password_reset'
            and actor_id = tests.id('amin') and entity_id = tests.id('ali')::text), 1::bigint, 'reset audit');

select * from finish();
rollback;
