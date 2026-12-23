begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(16);

select tests.create_occupant('ali') as ali \gset
select tests.create_occupant('abu') as abu \gset
select tests.create_occupant('siti') as siti \gset

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order)
values ('wifi', 'WiFi', 'fixed', 1, 15, 12000, 1),
       ('air', 'Air', 'variable', 1, 15, null, 2),
       ('elektrik', 'Elektrik', 'variable', 1, 15, null, 3);

-- B1: overdue bill, 3 obligations, 1 active payment, 1 voided payment.
insert into public.bills (id, category_code, billing_month, billed_on, due_date, total_sen, occupant_count, share_sen)
values ('00000000-0000-0000-0000-0000000000b1', 'wifi', '2026-10-01', '2026-10-01',
        current_date - 30, 9030, 3, 3010);
-- B2: pending bill, no amount, no obligations.
insert into public.bills (id, category_code, billing_month, billed_on, due_date)
values ('00000000-0000-0000-0000-0000000000b2', 'air', '2026-10-01', '2026-10-01', current_date - 30);
-- B3: not yet due, one on-time payment and one unpaid obligation.
insert into public.bills (id, category_code, billing_month, billed_on, due_date, total_sen, occupant_count, share_sen)
values ('00000000-0000-0000-0000-0000000000b3', 'elektrik', '2026-10-01', '2026-10-01',
        current_date + 10, 2000, 2, 1000);

insert into public.obligations (id, bill_id, occupant_id, amount_sen) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', :'ali', 3010),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000b1', :'abu', 3010),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000b1', :'siti', 3010),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000b3', :'ali', 1000),
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-0000000000b3', :'abu', 1000);

insert into public.payments (obligation_id, amount_sen, method, submitted_by, submitted_at, voided_at, voided_by) values
  ('00000000-0000-0000-0000-0000000000a1', 3010, 'self_reported', :'ali', now(), null, null),
  ('00000000-0000-0000-0000-0000000000a2', 3010, 'self_reported', :'abu', now() - interval '1 day', now(), :'ali'),
  ('00000000-0000-0000-0000-0000000000a4', 1000, 'self_reported', :'ali', now(), null, null);

select is((select reloptions from pg_class where relname = 'obligation_status'),
  '{security_invoker=true}'::text[], 'obligation_status is security_invoker');
select is((select reloptions from pg_class where relname = 'bill_summary'),
  '{security_invoker=true}'::text[], 'bill_summary is security_invoker');

select is((select array_agg(status order by status) from public.obligation_status
            where bill_id = '00000000-0000-0000-0000-0000000000b1'),
  array['overdue','overdue','paid'], 'B1 statuses are paid, overdue, overdue (voided payment counts as unpaid)');

select is((select status from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a2'),
  'overdue', 'voided payment is not joined');
select is((select payment_id from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a2'),
  null::uuid, 'voided payment id not exposed');
select is((select status from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a5'),
  'unpaid', 'not yet due and no payment is unpaid');
select is((select paid_late from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a1'),
  true, 'paid after deadline is paid_late');
select is((select paid_late from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a4'),
  false, 'paid before deadline is not paid_late');
select is((select paid_late from public.obligation_status where obligation_id = '00000000-0000-0000-0000-0000000000a3'),
  false, 'no active payment gives paid_late false, not null');

select is((select count(*)::int from public.obligation_status s
            where s.status is distinct from private.obligation_state(s.due_date, s.submitted_at, now())),
  0, 'inlined obligation_status agrees with private.obligation_state');

select results_eq($$select paid_count, overdue_count, collected_sen, outstanding_sen, obligation_count, is_pending
                      from public.bill_summary where bill_id = '00000000-0000-0000-0000-0000000000b1'$$,
  $$values (1, 2, 3010::bigint, 6020::bigint, 3, false)$$, 'B1 summary totals');

select results_eq($$select obligation_count, paid_count, overdue_count, collected_sen, outstanding_sen, is_pending
                      from public.bill_summary where bill_id = '00000000-0000-0000-0000-0000000000b2'$$,
  $$values (0, 0, 0, 0::bigint, 0::bigint, true)$$, 'pending bill has zero counts and sums');

select results_eq($$select paid_count, overdue_count, collected_sen, outstanding_sen
                      from public.bill_summary where bill_id = '00000000-0000-0000-0000-0000000000b3'$$,
  $$values (1, 0, 1000::bigint, 1000::bigint)$$, 'B3 not overdue yet');

select is((select count(*)::int from (
            select b.bill_id,
                   count(*) filter (where private.obligation_state(s.due_date, s.submitted_at, now()) = 'overdue')::int as ov
              from public.bill_summary b
              left join public.obligation_status s on s.bill_id = b.bill_id
             group by b.bill_id, b.overdue_count
            having count(*) filter (where private.obligation_state(s.due_date, s.submitted_at, now()) = 'overdue')::int
                   <> b.overdue_count) x),
  0, 'inlined bill_summary overdue_count agrees with private.obligation_state');

select col_type_is('public', 'bill_summary', 'collected_sen', 'bigint', 'collected_sen is bigint');
select col_type_is('public', 'bill_summary', 'overdue_count', 'integer', 'overdue_count is int');

select * from finish();
rollback;
