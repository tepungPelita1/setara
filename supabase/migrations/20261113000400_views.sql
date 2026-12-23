-- Derived views (spec section 7). Status is never stored.
--
-- The deadline instant and the paid / overdue / unpaid case are inlined on purpose:
-- security_invoker views run function calls as the querying role, and client roles
-- have no usage on schema private. supabase/tests/040_views_test.sql asserts that the
-- inlined logic agrees with private.obligation_state so the definitions cannot drift.

create view public.obligation_status
with (security_invoker = true)
as
select
  o.id as obligation_id,
  o.bill_id,
  o.occupant_id,
  o.amount_sen,
  b.category_code,
  b.billing_month,
  b.due_date,
  p.id as payment_id,
  p.submitted_at,
  p.method,
  case
    when p.id is not null then 'paid'
    when now() >= ((b.due_date + 1)::timestamp at time zone 'Asia/Kuala_Lumpur') then 'overdue'
    else 'unpaid'
  end as status,
  coalesce(p.submitted_at >= ((b.due_date + 1)::timestamp at time zone 'Asia/Kuala_Lumpur'), false) as paid_late
from public.obligations o
join public.bills b on b.id = o.bill_id
left join public.payments p on p.obligation_id = o.id and p.voided_at is null;

create view public.bill_summary
with (security_invoker = true)
as
select
  b.id as bill_id,
  b.category_code,
  b.billing_month,
  b.billed_on,
  b.due_date,
  b.total_sen,
  b.share_sen,
  b.occupant_count,
  b.surplus_sen,
  b.statement_path,
  b.locked_at,
  (b.total_sen is null) as is_pending,
  count(o.id)::int as obligation_count,
  (count(p.id))::int as paid_count,
  (count(o.id) filter (
    where p.id is null
      and now() >= ((b.due_date + 1)::timestamp at time zone 'Asia/Kuala_Lumpur')
  ))::int as overdue_count,
  coalesce(sum(o.amount_sen) filter (where p.id is not null), 0)::bigint as collected_sen,
  coalesce(sum(o.amount_sen) filter (where p.id is null), 0)::bigint as outstanding_sen
from public.bills b
left join public.obligations o on o.bill_id = b.id
left join public.payments p on p.obligation_id = o.id and p.voided_at is null
group by b.id;
