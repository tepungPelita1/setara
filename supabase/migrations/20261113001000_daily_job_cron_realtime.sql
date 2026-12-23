-- Daily job: create the month's bills and send deadline / overdue notifications.
-- Called by pg_cron as postgres; granted to no client role.

create function private.run_daily_jobs(p_today date default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_today date;
  v_month date;
  v_cat record;
  v_existing uuid;
  v_bills int := 0;
  v_soon int := 0;
  v_over int := 0;
begin
  v_today := coalesce(p_today, private.today_myt());
  v_month := private.month_start(v_today);

  -- 1. Generate this month's bills whose billing date has arrived.
  for v_cat in
    select c.code
      from public.bill_categories c
      cross join lateral private.bill_dates(c.billing_day, c.due_day, v_month) d
     where d.billed_on <= v_today
     order by c.sort_order, c.code
  loop
    select id into v_existing from public.bills
     where category_code = v_cat.code and billing_month = v_month;
    if v_existing is null then
      -- One failing category must not stop the other categories or the reminders.
      begin
        perform private.generate_bill(v_cat.code, v_month, null);
        v_bills := v_bills + 1;
      exception when others then
        raise warning 'run_daily_jobs: bill for category % failed: %', v_cat.code, sqlerrm;
        perform private.audit(null, 'job.bill_failed', 'bill_categories', v_cat.code, null,
          jsonb_build_object('billing_month', v_month, 'error', sqlerrm), sqlerrm);
      end;
    end if;
  end loop;

  -- 2. Deadline soon: unpaid, active occupants, due within the next 3 days.
  with ins as (
    insert into public.notifications (occupant_id, kind, bill_id, payload)
    select o.occupant_id, 'deadline_soon', b.id,
           jsonb_build_object('category_code', c.code, 'category_name', c.name,
                              'amount_sen', o.amount_sen, 'due_date', b.due_date)
      from public.obligations o
      join public.bills b on b.id = o.bill_id
      join public.bill_categories c on c.code = b.category_code
      join public.occupants oc on oc.id = o.occupant_id and oc.is_active
     where b.due_date between v_today and v_today + 3
       and not exists (select 1 from public.payments p
                        where p.obligation_id = o.id and p.voided_at is null)
    on conflict do nothing
    returning 1
  )
  select count(*) into v_soon from ins;

  -- 3. Overdue: unpaid, active occupants, due date already passed.
  with ins as (
    insert into public.notifications (occupant_id, kind, bill_id, payload)
    select o.occupant_id, 'overdue', b.id,
           jsonb_build_object('category_code', c.code, 'category_name', c.name,
                              'amount_sen', o.amount_sen, 'due_date', b.due_date)
      from public.obligations o
      join public.bills b on b.id = o.bill_id
      join public.bill_categories c on c.code = b.category_code
      join public.occupants oc on oc.id = o.occupant_id and oc.is_active
     where b.due_date < v_today
       and not exists (select 1 from public.payments p
                        where p.obligation_id = o.id and p.voided_at is null)
    on conflict do nothing
    returning 1
  )
  select count(*) into v_over from ins;

  return jsonb_build_object('bills_created', v_bills, 'deadline_soon', v_soon, 'overdue', v_over);
end;
$$;

revoke execute on function private.run_daily_jobs(date) from public, anon, authenticated, service_role;

-- 16:05 UTC = 00:05 Asia/Kuala_Lumpur. Scheduling by name replaces an existing job.
select cron.schedule('setara-daily', '5 16 * * *', $$select private.run_daily_jobs();$$);

-- Realtime: publish payments and notifications (never payment_details).
do $$
declare
  t text;
begin
  foreach t in array array['payments', 'notifications'] loop
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
