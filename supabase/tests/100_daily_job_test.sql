begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(36);

create temp table ids (k text primary key, v uuid);
grant all on ids to public;
insert into ids select 'amin', tests.create_occupant('amin', true);
insert into ids select 'ali', tests.create_occupant('ali');

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order) values
  ('sewa', 'Sewa Rumah', 'fixed', 1, 7, 120000, 1),
  ('air', 'Air', 'variable', 10, 20, null, 3);

-- Day 5: only sewa is billed; due 11-07 is within 3 days
select is(private.run_daily_jobs('2026-11-05'), '{"bills_created": 1, "deadline_soon": 2, "overdue": 0}'::jsonb,
  'day 5: sewa created, 2 deadline_soon');
select is(private.run_daily_jobs('2026-11-05'), '{"bills_created": 0, "deadline_soon": 0, "overdue": 0}'::jsonb,
  'rerun is idempotent');
select is((select count(*) from public.bills), 1::bigint, 'still one bill');
select is((select payload from public.notifications
            where kind = 'deadline_soon' and occupant_id = (select v from ids where k = 'ali')),
  '{"category_code":"sewa","category_name":"Sewa Rumah","amount_sen":60000,"due_date":"2026-11-07"}'::jsonb,
  'deadline_soon payload');
select is((select count(*) from public.notifications where kind = 'deadline_soon'
            and bill_id = (select id from public.bills where category_code = 'sewa')), 2::bigint,
  'deadline_soon rows carry bill_id');

-- Exclusions for deadline_soon: amin has an active payment, ali is inactive
delete from public.notifications where kind = 'deadline_soon';
insert into public.payments (obligation_id, amount_sen, method, submitted_by)
select o.id, o.amount_sen, 'admin_recorded', o.occupant_id
  from public.obligations o where o.occupant_id = (select v from ids where k = 'amin');
select is(private.run_daily_jobs('2026-11-05')->>'deadline_soon', '1', 'paid amin skipped, ali notified');
select is((select count(*) from public.notifications where kind = 'deadline_soon'
            and occupant_id = (select v from ids where k = 'amin')), 0::bigint, 'paid obligation gets no deadline_soon');
delete from public.notifications where kind = 'deadline_soon';
update public.occupants set is_active = false where username = 'ali';
select is(private.run_daily_jobs('2026-11-05')->>'deadline_soon', '0', 'inactive ali gets no deadline_soon');
update public.occupants set is_active = true where username = 'ali';

-- Exclusions for overdue
select is(private.run_daily_jobs('2026-11-08'), '{"bills_created": 0, "deadline_soon": 0, "overdue": 1}'::jsonb,
  'day 8: only unpaid ali is overdue');
select is((select count(*) from public.notifications where kind = 'overdue'
            and occupant_id = (select v from ids where k = 'amin')), 0::bigint, 'paid obligation gets no overdue');
delete from public.notifications where kind = 'overdue';
update public.occupants set is_active = false where username = 'ali';
select is(private.run_daily_jobs('2026-11-08')->>'overdue', '0', 'inactive ali gets no overdue');
update public.occupants set is_active = true where username = 'ali';

-- Void amin's payment: both are unpaid again, so both become overdue; second run adds none
update public.payments set voided_at = now(), voided_by = (select v from ids where k = 'amin');
select is(private.run_daily_jobs('2026-11-08')->>'overdue', '2', 'day 8: 2 overdue after void');
select is(private.run_daily_jobs('2026-11-08')->>'overdue', '0', 'overdue rerun is 0');

-- Day 10: air placeholder, amin only gets bill_needs_amount
select is(private.run_daily_jobs('2026-11-10')->>'bills_created', '1', 'day 10: air placeholder created');
select is((select count(*) from public.notifications where kind = 'bill_needs_amount'
            and occupant_id = (select v from ids where k = 'amin')), 1::bigint, 'amin gets bill_needs_amount');
select is((select count(*) from public.notifications where kind = 'bill_needs_amount'), 1::bigint,
  'only admins get bill_needs_amount');

-- February: billing day 31 clamps to the 28th
update public.bill_categories set billing_day = 31 where code = 'sewa';
select is(private.run_daily_jobs('2027-02-27')->>'bills_created', '1', 'feb 27: only air created, sewa not yet billed');
select is(private.run_daily_jobs('2027-02-28')->>'bills_created', '1', 'feb 28: sewa created');
select is((select billed_on from public.bills where category_code = 'sewa' and billing_month = '2027-02-01'),
  '2027-02-28'::date, 'feb billed_on clamped to 28');

-- Boundaries: March bill (sewa due 03-07). Reset sewa's billing day first.
update public.bill_categories set billing_day = 1 where code = 'sewa';
select private.run_daily_jobs('2027-03-03');
select is((select count(*) from public.notifications n join public.bills b on b.id = n.bill_id
            where b.billing_month = '2027-03-01' and b.category_code = 'sewa' and n.kind in ('deadline_soon', 'overdue')),
  0::bigint, 'due - 4: no reminder');
select private.run_daily_jobs('2027-03-04');
select is((select count(*) from public.notifications n join public.bills b on b.id = n.bill_id
            where b.billing_month = '2027-03-01' and b.category_code = 'sewa' and n.kind = 'deadline_soon'),
  2::bigint, 'due - 3: deadline_soon');
delete from public.notifications n using public.bills b
 where b.id = n.bill_id and b.billing_month = '2027-03-01' and n.kind = 'deadline_soon';
select private.run_daily_jobs('2027-03-07');
select is((select count(*) from public.notifications n join public.bills b on b.id = n.bill_id
            where b.billing_month = '2027-03-01' and b.category_code = 'sewa' and n.kind = 'deadline_soon'),
  2::bigint, 'due day: deadline_soon');
select is((select count(*) from public.notifications n join public.bills b on b.id = n.bill_id
            where b.billing_month = '2027-03-01' and b.category_code = 'sewa' and n.kind = 'overdue'),
  0::bigint, 'due day: not overdue');

-- Category-specific failure: wifi default exceeds the share bounds, so only wifi fails
insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
  values ('wifi', 'WiFi', 'fixed', 1, 15, 200000000, 2);
select lives_ok($$create temp table r1 as select private.run_daily_jobs('2027-04-12') as j$$, 'run survives failing category');
select is((select j->>'bills_created' from r1), '2', 'sewa and air created, wifi not counted');
select is((select count(*) from public.bills where category_code = 'wifi'), 0::bigint, 'no wifi bill');
select is((select count(*) from public.audit_log where action = 'job.bill_failed' and entity_id = 'wifi'), 1::bigint,
  'wifi failure audited');
select is((select count(*) from public.notifications n join public.bills b on b.id = n.bill_id
            where b.billing_month = '2027-03-01' and b.category_code = 'sewa' and n.kind = 'overdue'),
  2::bigint, 'reminders still produced for existing unpaid obligations');

-- Global failure: no active occupants
update public.bill_categories set default_amount_sen = 12000 where code = 'wifi';
update public.occupants set is_active = false;
select lives_ok($$create temp table r2 as select private.run_daily_jobs('2027-05-12') as j$$, 'run survives no occupants');
select is((select j->>'bills_created' from r2), '1', 'only air placeholder created');
select is((select count(*) from public.audit_log where action = 'job.bill_failed' and entity_id = 'sewa'), 1::bigint,
  'sewa failure audited');
update public.occupants set is_active = true;
select is(private.run_daily_jobs('2027-05-12')->>'bills_created', '2', 'self-heals: sewa and wifi created');

select is((select schedule from cron.job where jobname = 'setara-daily'), '5 16 * * *', 'cron schedule');
select ok(exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'payments'),
  'payments published');
select ok(exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications')
  and not exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'payment_details'),
  'notifications published, payment_details not');
select ok(not has_function_privilege('authenticated', 'private.run_daily_jobs(date)', 'execute')
  and not has_function_privilege('anon', 'private.run_daily_jobs(date)', 'execute'), 'no client execute');

select * from finish();
rollback;
