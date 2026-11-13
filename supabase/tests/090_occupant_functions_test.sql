begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(48);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');
insert into ids select 'abu', tests.create_occupant('abu');

create function tests.id(p text) returns uuid language sql stable as $$ select v from ids where k = p $$;
grant execute on function tests.id(text) to authenticated, service_role;

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
values ('sewa', 'Sewa Rumah', 'fixed', 1, 7, 120000, 1);

insert into storage.objects (bucket_id, name) values ('house-assets', 'recipient/qr-1.png');
insert into auth.sessions (id, user_id) select gen_random_uuid(), v from ids where k = 'abu';

select tests.authenticate_as(tests.id('amin'));
insert into ids select 'bill', public.create_bill_now('sewa');
insert into ids select 'ob_abu', id from public.obligations where bill_id = tests.id('bill') and occupant_id = tests.id('abu');
select tests.clear_authentication();

insert into public.notifications (occupant_id, kind) select v, 'payment_recorded' from ids where k = 'ali';
insert into public.notifications (occupant_id, kind) select v, 'payment_recorded' from ids where k = 'abu';
insert into ids select 'n_ali', id from public.notifications where occupant_id = tests.id('ali') and kind = 'payment_recorded';
insert into ids select 'n_abu', id from public.notifications where occupant_id = tests.id('abu') and kind = 'payment_recorded';

-- recipient
select tests.authenticate_as(tests.id('amin'));
select throws_ok(format($$select public.set_payment_recipient(%L, 'recipient/qr-1.png', 'A', 'B', '1')$$, tests.id('ali')),
  'P0001', 'SETARA_RECIPIENT_NOT_ADMIN', 'recipient must be admin');
select throws_ok(format($$select public.set_payment_recipient(%L, 'recipient/none.png', 'A', 'B', '1')$$, tests.id('amin')),
  'P0001', 'SETARA_FILE_MISSING', 'missing QR object');
select throws_ok(format($$select public.set_payment_recipient(%L, 'other/qr-1.png', 'A', 'B', '1')$$, tests.id('amin')),
  'P0001', 'SETARA_FILE_MISSING', 'QR outside recipient/');
select throws_ok(format($$select public.set_payment_recipient(%L, 'recipient/qr-1.png', 'A', 'B', '1')$$, gen_random_uuid()),
  'P0001', 'SETARA_NOT_FOUND', 'unknown recipient');
select lives_ok(format($$select public.set_payment_recipient(%L, 'recipient/qr-1.png', 'Amin', 'Maybank', '123')$$, tests.id('amin')),
  'set recipient');
select is((select account_number from public.payment_recipient), '123', 'recipient row stored');
select cmp_ok((select count(*) from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and granted), '>=', 1::bigint, 'advisory lock held after set_payment_recipient');
select is((select count(*) from pg_proc where proname in ('set_payment_recipient', 'set_occupant_admin', 'set_occupant_active') and pronamespace = 'public'::regnamespace and prosrc like '%private.lock_admin_roles()%'), 3::bigint, 'all three functions take the admin-roles lock');
select is((select count(*) from public.audit_log where action = 'recipient.updated' and entity = 'payment_recipient'), 1::bigint, 'recipient audit');

-- admin flags
select throws_ok(format('select public.set_occupant_admin(%L, false)', tests.id('amin')), 'P0001', 'SETARA_LAST_ADMIN', 'last admin');
select throws_ok(format('select public.set_occupant_admin(%L, true)', gen_random_uuid()), 'P0001', 'SETARA_NOT_FOUND', 'unknown occupant');
select lives_ok(format('select public.set_occupant_admin(%L, true)', tests.id('ali')), 'grant admin');
select is((select count(*) from public.audit_log where action = 'occupant.admin_granted'), 1::bigint, 'grant audit');
select throws_ok(format('select public.set_occupant_admin(%L, false)', tests.id('amin')), 'P0001', 'SETARA_IS_RECIPIENT', 'recipient cannot lose admin');
select lives_ok(format('select public.set_occupant_admin(%L, false)', tests.id('ali')), 'revoke admin');
select is((select count(*) from public.audit_log where action = 'occupant.admin_revoked'), 1::bigint, 'revoke audit');

-- Recipient guard on deactivation. Reaching SETARA_IS_RECIPIENT needs a caller other than the target
-- (SELF is checked first), so ali is made admin temporarily and tries to deactivate amin (the recipient).
-- SETARA_LAST_ADMIN cannot be reached through set_occupant_active: the caller is always an active admin
-- and must differ from the target, so another active admin always exists.
select lives_ok(format('select public.set_occupant_admin(%L, true)', tests.id('ali')), 'grant admin again');
select tests.authenticate_as(tests.id('ali'));
select throws_ok(format('select public.set_occupant_active(%L, false)', tests.id('amin')), 'P0001', 'SETARA_IS_RECIPIENT', 'recipient cannot be deactivated');
select lives_ok(format('select public.set_occupant_admin(%L, false)', tests.id('ali')), 'ali demotes self again');
select tests.authenticate_as(tests.id('amin'));

-- update_occupant
select throws_ok(format($$select public.update_occupant(%L, 'Abu', null, '2026-05-01', '2026-04-01')$$, tests.id('abu')),
  'P0001', 'SETARA_INVALID_DATE', 'left before joined');
select lives_ok(format($$select public.update_occupant(%L, 'Abu Bakar', null, '2026-01-01', null)$$, tests.id('abu')), 'update occupant');
select is((select full_name from public.occupants where id = tests.id('abu')), 'Abu Bakar', 'name updated');
select is((select count(*) from public.audit_log where action = 'occupant.updated'), 1::bigint, 'update audit');

-- active flag
select throws_ok(format('select public.set_occupant_active(%L, false)', tests.id('amin')), 'P0001', 'SETARA_SELF_DEACTIVATE', 'self deactivate');
select lives_ok(format('select public.set_occupant_active(%L, false)', tests.id('abu')), 'deactivate abu');
select tests.clear_authentication();
select is((select count(*) from auth.sessions where user_id = tests.id('abu')), 0::bigint, 'abu sessions deleted');
select tests.authenticate_as(tests.id('amin'));
select is((select count(*) from public.audit_log where action = 'occupant.deactivated'), 1::bigint, 'deactivate audit');
select lives_ok(format('select public.set_occupant_active(%L, false)', tests.id('abu')), 'no-op deactivate');
select is((select count(*) from public.audit_log where action = 'occupant.deactivated'), 1::bigint, 'no-op writes no audit');

-- deactivated abu
select tests.authenticate_as(tests.id('abu'));
select throws_ok(format($$select public.submit_payment(%L, 'x/y.png')$$, tests.id('ob_abu')), 'P0001', 'SETARA_NOT_OCCUPANT', 'deactivated cannot submit');
select is((select count(*) from public.bills), 0::bigint, 'deactivated sees no bills');

-- admin can still settle, then reactivate
select tests.authenticate_as(tests.id('amin'));
select lives_ok(format($$select public.admin_record_payment(%L, 'Bayar tunai')$$, tests.id('ob_abu')), 'admin settles deactivated occupant');
select lives_ok(format('select public.set_occupant_active(%L, true)', tests.id('abu')), 'reactivate');
select tests.authenticate_as(tests.id('abu'));
select is((select count(*) from public.bills), 1::bigint, 'reactivated abu reads bills');

-- notifications and service-only functions as a normal user
select tests.authenticate_as(tests.id('ali'));
select is(public.mark_notifications_read(array[tests.id('n_ali'), tests.id('n_abu')]), 1, 'marks only own');
select is(public.mark_notifications_read('{}'), 0, 'empty array returns 0');
select throws_ok($$select public.svc_create_occupant(null, gen_random_uuid(), 'zed', 'Zed', null, false)$$, '42501');
select throws_ok($$select public.svc_log(null, 'a', 'b', 'c', null)$$, '42501');
select throws_ok(format('select public.svc_password_changed(%L)', tests.id('ali')), '42501');
select tests.clear_authentication();
select is((select read_at is null from public.notifications where id = tests.id('n_abu')), true, 'abu notification unread');
set local role anon;
select throws_ok($$select public.mark_notifications_read('{}')$$, '42501');
select tests.clear_authentication();

-- service role
insert into auth.users (id, email, aud, role, instance_id)
values ('11111111-1111-1111-1111-111111111111', 'siti@setara.internal', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
select tests.authenticate_service();
select lives_ok(format('select public.svc_password_changed(%L)', tests.id('ali')), 'password changed');
select is((select must_change_password from public.occupants where id = tests.id('ali')), false, 'flag cleared');
select lives_ok($$select public.svc_create_occupant(null, '11111111-1111-1111-1111-111111111111', 'siti', 'Siti Aminah', null, false)$$, 'svc_create_occupant');
select is((select must_change_password from public.occupants where username = 'siti'), true, 'new occupant must change password');
select is((select count(*) from public.audit_log where action = 'occupant.created' and entity_id = '11111111-1111-1111-1111-111111111111'), 1::bigint, 'created audit');
select lives_ok($$select public.svc_log(null, 'auth.login_failed', 'occupants', 'x', 'test')$$, 'svc_log');
select is((select count(*) from public.audit_log where action = 'occupant.password_changed' and actor_id = tests.id('ali')), 1::bigint, 'password audit');

select * from finish();
rollback;
