begin;
select tests.clear_seed();
create extension if not exists pgtap with schema extensions;
select plan(17);

select is(private.allocate_share(120000, 8), 15000::bigint, 'rent splits evenly');
select is(private.allocate_share(24005, 8), 3010::bigint, 'rounds up to 10 sen');
select is(private.allocate_share(24001, 8), 3010::bigint, '1 sen over still rounds up');
select is(private.allocate_share(5, 1), 10::bigint, 'single occupant, sub-10 sen');
select is(private.allocate_share(100000000, 7), 14285720::bigint, 'upper bound');
select throws_ok($$select private.allocate_share(0, 8)$$, 'P0001', 'SETARA_INVALID_AMOUNT');
select throws_ok($$select private.allocate_share(100000001, 8)$$, 'P0001', 'SETARA_INVALID_AMOUNT');
select throws_ok($$select private.allocate_share(1000, 0)$$, 'P0001', 'SETARA_NO_OCCUPANTS');
select results_eq($$select * from private.bill_dates(31, 31, '2027-02-01')$$, $$values ('2027-02-28'::date, '2027-02-28'::date)$$, 'Feb clamps');
select results_eq($$select * from private.bill_dates(25, 5, '2026-11-01')$$, $$values ('2026-11-25'::date, '2026-12-05'::date)$$, 'due rolls to next month');
select results_eq($$select * from private.bill_dates(1, 7, '2026-11-01')$$, $$values ('2026-11-01'::date, '2026-11-07'::date)$$, 'same month');
select results_eq($$select * from private.bill_dates(30, 31, '2027-01-01')$$, $$values ('2027-01-30'::date, '2027-01-31'::date)$$, 'due later same month');
select results_eq($$select * from private.bill_dates(28, 31, '2027-02-01')$$, $$values ('2027-02-28'::date, '2027-02-28'::date)$$, 'due day clamps onto billing day');
select is(private.deadline_at('2026-11-07'), '2026-11-07 16:00:00+00'::timestamptz, 'deadline is 00:00 MYT next day');
select is(private.obligation_state('2026-11-07', null, '2026-11-07 15:59:59+00'), 'unpaid', '23:59:59 MYT still unpaid');
select is(private.obligation_state('2026-11-07', null, '2026-11-07 16:00:00+00'), 'overdue', '00:00 MYT next day overdue');
select is(private.obligation_state('2026-11-07', '2026-11-09 01:00+00', '2026-11-20 00:00+00'), 'paid', 'paid wins');

select * from finish();
rollback;
