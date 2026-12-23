begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(36);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order) values
  ('sewa', 'Sewa Rumah', 'fixed', 1, 7, 120000, 1),
  ('air', 'Air', 'variable', 10, 20, null, 3);

create function tests.id(p text) returns uuid language sql stable as $$ select v from ids where k = p $$;
grant execute on function tests.id(text) to authenticated;

select tests.authenticate_as(tests.id('amin'));
insert into ids select 'bill', public.create_bill_now('sewa');
insert into ids select 'ob_ali', id from public.obligations where bill_id = tests.id('bill') and occupant_id = tests.id('ali');
insert into ids select 'ob_abu', id from public.obligations where bill_id = tests.id('bill') and occupant_id = tests.id('abu');
insert into ids select 'ob_amin', id from public.obligations where bill_id = tests.id('bill') and occupant_id = tests.id('amin');
select tests.clear_authentication();

insert into storage.objects (bucket_id, name, owner, owner_id)
select 'receipts', v || '/r.png', v, v::text from ids where k = 'ali';

-- ali submits
select tests.authenticate_as(tests.id('ali'));
insert into ids select 'p1', public.submit_payment(tests.id('ob_ali'), tests.id('ali')::text || '/r.png');
select ok(tests.id('p1') is not null, 'submit_payment returns an id');
select is((select status from public.obligation_status where obligation_id = tests.id('ob_ali')), 'paid', 'status paid');
select is((select count(*) from public.audit_log where action = 'payment.submitted' and entity_id = tests.id('p1')::text), 0::bigint, 'ali cannot read audit log (admin only)');
select is((select payload ->> 'category_code' from public.notifications where kind = 'payment_submitted' and occupant_id = tests.id('ali')), 'sewa', 'payment_submitted notification');
select is((select amount_sen from public.payments where id = tests.id('p1')),
  (select amount_sen from public.obligations where id = tests.id('ob_ali')), 'payment amount equals obligation amount');
select is((select count(*) from public.payment_details), 1::bigint, 'ali sees own payment_details');
select throws_ok(format('select public.submit_payment(%L, %L)', tests.id('ob_ali'), tests.id('ali')::text || '/r.png'),
  'P0001', 'SETARA_ALREADY_PAID', 'second submit refused');
select is((select count(*) from public.payments where obligation_id = tests.id('ob_ali') and voided_at is null), 1::bigint, 'exactly one active payment');
select throws_ok(format('select public.submit_payment(%L, %L)', gen_random_uuid(), tests.id('ali')::text || '/r.png'),
  'P0001', 'SETARA_NOT_FOUND', 'unknown obligation');

select tests.clear_authentication();
select is((select locked_at is not null from public.bills where id = tests.id('bill')), true, 'bill locked');
select is((select count(*) from public.audit_log where action = 'payment.submitted' and entity_id = tests.id('p1')::text
  and entity = 'payments' and new_value ->> 'method' = 'self_reported'), 1::bigint, 'submitted audit');
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format('select public.set_bill_amount(%L, 130000)', tests.id('bill')), 'P0001', 'SETARA_BILL_LOCKED', 'amount locked after first payment');

-- abu
select tests.authenticate_as(tests.id('abu'));
select throws_ok(format('select public.submit_payment(%L, %L)', tests.id('ob_ali'), tests.id('ali')::text || '/r.png'),
  'P0001', 'SETARA_NOT_OWNER', 'not owner');
select throws_ok(format('select public.submit_payment(%L, %L)', tests.id('ob_abu'), tests.id('ali')::text || '/r.png'),
  'P0001', 'SETARA_FILE_MISSING', 'other folder');
select throws_ok(format('select public.submit_payment(%L, %L)', tests.id('ob_abu'), tests.id('abu')::text || '/missing.png'),
  'P0001', 'SETARA_FILE_MISSING', 'missing object');
select throws_ok(format('select public.submit_payment(%L, null)', tests.id('ob_abu')), 'P0001', 'SETARA_FILE_MISSING', 'null path');
select throws_ok(format($$select public.submit_payment(%L, '')$$, tests.id('ob_abu')), 'P0001', 'SETARA_FILE_MISSING', 'empty path');
select is((select count(*) from public.payment_details), 0::bigint, 'abu sees no payment_details');

-- admin reset
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format($$select public.reset_payment(%L, '')$$, tests.id('p1')), 'P0001', 'SETARA_REASON_REQUIRED', 'blank reason');
select throws_ok(format($$select public.reset_payment(%L, 'x')$$, gen_random_uuid()), 'P0001', 'SETARA_NOT_FOUND', 'unknown payment');
select lives_ok(format($$select public.reset_payment(%L, 'Resit salah')$$, tests.id('p1')), 'reset');
select is((select count(*) from public.payments where obligation_id = tests.id('ob_ali')), 1::bigint, 'row kept');
select is((select voided_at is not null from public.payments where id = tests.id('p1')), true, 'voided_at set');
select ok((select status from public.obligation_status where obligation_id = tests.id('ob_ali')) in ('unpaid', 'overdue'), 'status back to unpaid/overdue');
select is((select reason from public.audit_log where action = 'payment.reset' and entity_id = tests.id('p1')::text), 'Resit salah', 'reset audit reason');
select is((select void_reason from public.payment_details where payment_id = tests.id('p1')), 'Resit salah', 'void_reason stored');
select tests.clear_authentication();
select is((select payload ->> 'reason' from public.notifications where kind = 'payment_reset' and occupant_id = tests.id('ali')), 'Resit salah', 'reset notification reason');
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format($$select public.reset_payment(%L, 'lagi')$$, tests.id('p1')), 'P0001', 'SETARA_ALREADY_VOIDED', 'already voided');

-- ali resubmits
select tests.authenticate_as(tests.id('ali'));
select lives_ok(format('select public.submit_payment(%L, %L)', tests.id('ob_ali'), tests.id('ali')::text || '/r.png'), 'resubmit after reset');
select is((select count(*) from public.payments where obligation_id = tests.id('ob_ali')), 2::bigint, 'two rows');
select is((select count(*) from public.payments where obligation_id = tests.id('ob_ali') and voided_at is null), 1::bigint, 'one active');
select throws_ok(format($$select public.admin_record_payment(%L, 'nota')$$, tests.id('ob_abu')), 'P0001', 'SETARA_NOT_ADMIN', 'ali not admin');

-- admin records own
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format($$select public.admin_record_payment(%L, '  ')$$, tests.id('ob_amin')), 'P0001', 'SETARA_REASON_REQUIRED', 'blank note');
insert into ids select 'p3', public.admin_record_payment(tests.id('ob_amin'), 'Ketua rumah - bayaran sendiri');
select is((select method from public.payments where id = tests.id('p3')), 'admin_recorded', 'admin_recorded method');
select is((select receipt_path from public.payment_details where payment_id = tests.id('p3')), null, 'no receipt');

-- pending bill
select tests.clear_authentication();
insert into ids select 'air', gen_random_uuid();
insert into public.bills (id, category_code, billing_month, billed_on, due_date)
select v, 'air', date_trunc('month', now())::date, current_date, current_date + 5 from ids where k = 'air';
insert into public.obligations (id, bill_id, occupant_id, amount_sen)
values ('00000000-0000-0000-0000-0000000000a1', tests.id('air'), tests.id('ali'), 100);
select throws_ok($$select private.insert_payment('00000000-0000-0000-0000-0000000000a1', 'self_reported', null, null, null)$$,
  'P0001', 'SETARA_BILL_PENDING', 'pending bill refused');

select * from finish();
rollback;
