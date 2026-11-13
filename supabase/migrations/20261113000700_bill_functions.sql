-- Bill generation, amount entry and category config (spec sections 9 and 10).
-- Order: shared helpers, private bill logic, public RPCs, grants.

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create function private.audit(
  p_actor_id uuid, p_action text, p_entity text, p_entity_id text,
  p_old jsonb, p_new jsonb, p_reason text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, entity, entity_id, old_value, new_value, reason)
  values (p_actor_id, p_action, p_entity, p_entity_id, p_old, p_new, p_reason);
$$;

create function private.notify(
  p_occupant_id uuid, p_kind text, p_bill_id uuid, p_payment_id uuid, p_payload jsonb
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.notifications (occupant_id, kind, bill_id, payment_id, payload)
  values (p_occupant_id, p_kind, p_bill_id, p_payment_id, coalesce(p_payload, '{}'::jsonb))
  on conflict do nothing;
$$;

-- ---------------------------------------------------------------------------
-- Private bill logic
-- ---------------------------------------------------------------------------

-- Replaces a bill's obligations with one per active occupant and sets the amounts.
-- Refuses a locked bill or one with any payment (voided or not), so no payment is lost.
-- Takes one snapshot of the active occupants and uses it for count, rows and notifications.
create function private.create_obligations(p_bill_id uuid, p_total_sen bigint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_count int;
  v_share bigint;
  v_code text;
  v_name text;
  v_due date;
  v_locked timestamptz;
  v_occ uuid;
begin
  select locked_at, category_code, due_date into v_locked, v_code, v_due
    from public.bills where id = p_bill_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_locked is not null or exists (
    select 1 from public.payments p
      join public.obligations o on o.id = p.obligation_id
     where o.bill_id = p_bill_id
  ) then
    raise exception 'SETARA_BILL_LOCKED' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(id order by display_order), '{}') into v_ids
    from public.occupants where is_active;
  v_count := coalesce(array_length(v_ids, 1), 0);
  if v_count < 1 then
    raise exception 'SETARA_NO_OCCUPANTS' using errcode = 'P0001';
  end if;
  v_share := private.allocate_share(p_total_sen, v_count);

  delete from public.obligations where bill_id = p_bill_id;

  update public.bills
     set total_sen = p_total_sen, occupant_count = v_count, share_sen = v_share, updated_at = now()
   where id = p_bill_id;
  select name into v_name from public.bill_categories where code = v_code;

  foreach v_occ in array v_ids loop
    insert into public.obligations (bill_id, occupant_id, amount_sen)
    values (p_bill_id, v_occ, v_share);
    perform private.notify(v_occ, 'new_bill', p_bill_id, null, jsonb_build_object(
      'category_code', v_code, 'category_name', v_name,
      'amount_sen', v_share, 'due_date', v_due));
  end loop;
end;
$$;

-- Creates the bill for a category and month, or returns the existing one.
create function private.generate_bill(p_category_code text, p_month date, p_actor_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cat public.bill_categories;
  v_month date := private.month_start(p_month);
  v_billed date;
  v_due date;
  v_id uuid;
  r record;
begin
  select * into v_cat from public.bill_categories where code = p_category_code;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  select d.billed_on, d.due_date into v_billed, v_due
    from private.bill_dates(v_cat.billing_day, v_cat.due_day, v_month) d;

  insert into public.bills (category_code, billing_month, billed_on, due_date, created_by)
  values (v_cat.code, v_month, v_billed, v_due, p_actor_id)
  on conflict (category_code, billing_month) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.bills
     where category_code = v_cat.code and billing_month = v_month;
    return v_id;
  end if;

  if v_cat.kind = 'fixed' then
    perform private.create_obligations(v_id, v_cat.default_amount_sen);
  else
    for r in select id from public.occupants where is_active and is_admin loop
      perform private.notify(r.id, 'bill_needs_amount', v_id, null, jsonb_build_object(
        'category_code', v_cat.code, 'category_name', v_cat.name, 'billing_month', v_month));
    end loop;
  end if;

  perform private.audit(p_actor_id, 'bill.created', 'bills', v_id::text, null,
    jsonb_build_object('category_code', v_cat.code, 'billing_month', v_month,
      'billed_on', v_billed, 'due_date', v_due, 'total_sen', v_cat.default_amount_sen), null);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Public RPCs
-- ---------------------------------------------------------------------------

create function public.create_bill_now(p_category_code text, p_billing_month date default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_current date := private.month_start(private.today_myt());
  v_month date := private.month_start(coalesce(p_billing_month, private.today_myt()));
begin
  if v_month not in (v_current, (v_current + interval '1 month')::date) then
    raise exception 'SETARA_INVALID_MONTH' using errcode = 'P0001';
  end if;
  return private.generate_bill(p_category_code, v_month, v_actor);
end;
$$;

create function public.set_bill_amount(
  p_bill_id uuid, p_total_sen bigint, p_due_date date default null, p_statement_path text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_bill public.bills;
begin
  select * into v_bill from public.bills where id = p_bill_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_bill.locked_at is not null then
    raise exception 'SETARA_BILL_LOCKED' using errcode = 'P0001';
  end if;
  if p_total_sen is null or p_total_sen < 1 or p_total_sen > 100000000 then
    raise exception 'SETARA_INVALID_AMOUNT' using errcode = 'P0001';
  end if;
  if p_due_date is not null and p_due_date < v_bill.billed_on then
    raise exception 'SETARA_INVALID_DATE' using errcode = 'P0001';
  end if;
  if p_statement_path is not null
     and (p_statement_path not like p_bill_id::text || '/%'
          or not private.object_exists('bill-statements', p_statement_path)) then
    raise exception 'SETARA_FILE_MISSING' using errcode = 'P0001';
  end if;

  if p_due_date is not null or p_statement_path is not null then
    update public.bills
       set due_date = coalesce(p_due_date, due_date),
           statement_path = coalesce(p_statement_path, statement_path),
           updated_at = now()
     where id = p_bill_id;
  end if;
  perform private.create_obligations(p_bill_id, p_total_sen);

  perform private.audit(v_actor, 'bill.amount_set', 'bills', p_bill_id::text,
    jsonb_build_object('total_sen', v_bill.total_sen, 'due_date', v_bill.due_date),
    jsonb_build_object('total_sen', p_total_sen,
      'due_date', coalesce(p_due_date, v_bill.due_date)), null);
end;
$$;

create function public.set_bill_statement(p_bill_id uuid, p_statement_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_old text;
begin
  select statement_path into v_old from public.bills where id = p_bill_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_statement_path is null
     or p_statement_path not like p_bill_id::text || '/%'
     or not private.object_exists('bill-statements', p_statement_path) then
    raise exception 'SETARA_FILE_MISSING' using errcode = 'P0001';
  end if;
  update public.bills set statement_path = p_statement_path, updated_at = now()
   where id = p_bill_id;
  perform private.audit(v_actor, 'bill.statement_set', 'bills', p_bill_id::text,
    jsonb_build_object('statement_path', v_old),
    jsonb_build_object('statement_path', p_statement_path), null);
end;
$$;

create function public.set_bill_due_date(p_bill_id uuid, p_due_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_bill public.bills;
begin
  select * into v_bill from public.bills where id = p_bill_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_due_date is null or p_due_date < v_bill.billed_on then
    raise exception 'SETARA_INVALID_DATE' using errcode = 'P0001';
  end if;
  update public.bills set due_date = p_due_date, updated_at = now() where id = p_bill_id;
  perform private.audit(v_actor, 'bill.due_date_set', 'bills', p_bill_id::text,
    jsonb_build_object('due_date', v_bill.due_date),
    jsonb_build_object('due_date', p_due_date), null);
end;
$$;

create function public.update_category(
  p_code text, p_billing_day int, p_due_day int, p_default_amount_sen bigint default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_cat public.bill_categories;
begin
  select * into v_cat from public.bill_categories where code = p_code for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_billing_day is null or p_billing_day not between 1 and 31
     or p_due_day is null or p_due_day not between 1 and 31 then
    raise exception 'SETARA_INVALID_DATE' using errcode = 'P0001';
  end if;
  if v_cat.kind = 'variable' then
    if p_default_amount_sen is not null then
      raise exception 'SETARA_INVALID_AMOUNT' using errcode = 'P0001';
    end if;
  elsif p_default_amount_sen is null or p_default_amount_sen < 1
        or p_default_amount_sen > 100000000 then
    raise exception 'SETARA_INVALID_AMOUNT' using errcode = 'P0001';
  end if;

  update public.bill_categories
     set billing_day = p_billing_day, due_day = p_due_day,
         default_amount_sen = p_default_amount_sen, updated_at = now()
   where code = p_code;
  perform private.audit(v_actor, 'category.updated', 'bill_categories', p_code,
    jsonb_build_object('billing_day', v_cat.billing_day, 'due_day', v_cat.due_day,
      'default_amount_sen', v_cat.default_amount_sen),
    jsonb_build_object('billing_day', p_billing_day, 'due_day', p_due_day,
      'default_amount_sen', p_default_amount_sen), null);
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke execute on function
  private.audit(uuid, text, text, text, jsonb, jsonb, text),
  private.notify(uuid, text, uuid, uuid, jsonb),
  private.create_obligations(uuid, bigint),
  private.generate_bill(text, date, uuid),
  public.create_bill_now(text, date),
  public.set_bill_amount(uuid, bigint, date, text),
  public.set_bill_statement(uuid, text),
  public.set_bill_due_date(uuid, date),
  public.update_category(text, int, int, bigint)
  from public, anon;

grant execute on function
  public.create_bill_now(text, date),
  public.set_bill_amount(uuid, bigint, date, text),
  public.set_bill_statement(uuid, text),
  public.set_bill_due_date(uuid, date),
  public.update_category(text, int, int, bigint)
  to authenticated, service_role;
