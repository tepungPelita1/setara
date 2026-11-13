-- Pure helpers: money split, bill dates, deadline and obligation status.
-- Called only by postgres/security definer code; nothing is granted to client roles.

-- Per-occupant share in sen, rounded up to the next 10 sen.
create or replace function private.allocate_share(p_total_sen bigint, p_count int)
returns bigint
language plpgsql
immutable
security invoker
set search_path = ''
as $$
begin
  if p_total_sen is null or p_total_sen < 1 or p_total_sen > 100000000 then
    raise exception 'SETARA_INVALID_AMOUNT' using errcode = 'P0001';
  end if;
  if p_count is null or p_count < 1 then
    raise exception 'SETARA_NO_OCCUPANTS' using errcode = 'P0001';
  end if;
  return ((p_total_sen + p_count::bigint * 10 - 1) / (p_count::bigint * 10)) * 10;
end;
$$;

-- Billing date and due date for a month (p_month is any date in that month).
create or replace function private.bill_dates(p_billing_day int, p_due_day int, p_month date)
returns table (billed_on date, due_date date)
language sql
immutable
security invoker
set search_path = ''
as $$
  with m as (
    select date_trunc('month', p_month)::date as m0
  ),
  d as (
    select m0,
           (m0 + least(p_billing_day,
              extract(day from (m0 + interval '1 month - 1 day'))::int) - 1) as billed,
           (m0 + least(p_due_day,
              extract(day from (m0 + interval '1 month - 1 day'))::int) - 1) as due_same,
           ((m0 + interval '1 month')::date + least(p_due_day,
              extract(day from (m0 + interval '2 month - 1 day'))::int) - 1) as due_next
    from m
  )
  select billed, case when due_same >= billed then due_same else due_next end
  from d;
$$;

-- Instant at which an obligation becomes overdue: 00:00 MYT the day after the due date.
create or replace function private.deadline_at(p_due_date date)
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$
  select ((p_due_date + 1)::timestamp at time zone 'Asia/Kuala_Lumpur');
$$;

create or replace function private.today_myt()
returns date
language sql
stable
security invoker
set search_path = ''
as $$
  select (now() at time zone 'Asia/Kuala_Lumpur')::date;
$$;

create or replace function private.month_start(p_day date)
returns date
language sql
immutable
security invoker
set search_path = ''
as $$
  select date_trunc('month', p_day)::date;
$$;

create or replace function private.obligation_state(p_due_date date, p_paid_at timestamptz, p_at timestamptz)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when p_paid_at is not null then 'paid'
    when p_at >= private.deadline_at(p_due_date) then 'overdue'
    else 'unpaid'
  end;
$$;
