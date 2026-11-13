-- Payment RPCs: occupant reports, admin records, admin resets (spec sections 6.3-6.6, 6.8, 6.9, 9).

-- Inserts the payment and its details. Locks the bill row first so it serializes with
-- set_bill_amount, and sets bills.locked_at in the same transaction (it stays set after a reset).
create function private.insert_payment(
  p_obligation_id uuid, p_method text, p_actor_id uuid, p_receipt_path text, p_note text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_bill_id uuid;
  v_amount bigint;
  v_total bigint;
  v_id uuid;
begin
  select o.bill_id, o.amount_sen into v_bill_id, v_amount
    from public.obligations o where o.id = p_obligation_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;

  select b.total_sen into v_total from public.bills b where b.id = v_bill_id for update;
  if v_total is null then
    raise exception 'SETARA_BILL_PENDING' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.payments where obligation_id = p_obligation_id and voided_at is null) then
    raise exception 'SETARA_ALREADY_PAID' using errcode = 'P0001';
  end if;

  begin
    insert into public.payments (obligation_id, amount_sen, method, submitted_by)
    values (p_obligation_id, v_amount, p_method, p_actor_id)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'SETARA_ALREADY_PAID' using errcode = 'P0001';
  end;

  insert into public.payment_details (payment_id, receipt_path, note)
  values (v_id, p_receipt_path, p_note);

  update public.bills set locked_at = coalesce(locked_at, now()) where id = v_bill_id;
  return v_id;
end;
$$;

create function public.submit_payment(p_obligation_id uuid, p_receipt_path text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_occupant();
  v_owner uuid;
  v_bill_id uuid;
  v_id uuid;
  v_payload jsonb;
begin
  select o.occupant_id, o.bill_id into v_owner, v_bill_id
    from public.obligations o where o.id = p_obligation_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_owner <> v_actor then
    raise exception 'SETARA_NOT_OWNER' using errcode = 'P0001';
  end if;
  if p_receipt_path is null or p_receipt_path = ''
     or p_receipt_path not like v_actor::text || '/%'
     or not private.object_exists('receipts', p_receipt_path) then
    raise exception 'SETARA_FILE_MISSING' using errcode = 'P0001';
  end if;

  v_id := private.insert_payment(p_obligation_id, 'self_reported', v_actor, p_receipt_path, null);

  select jsonb_build_object('category_code', c.code, 'category_name', c.name, 'amount_sen', p.amount_sen)
    into v_payload
    from public.payments p
    join public.bills b on b.id = v_bill_id
    join public.bill_categories c on c.code = b.category_code
   where p.id = v_id;

  perform private.audit(v_actor, 'payment.submitted', 'payments', v_id::text, null,
    jsonb_build_object('obligation_id', p_obligation_id,
      'amount_sen', v_payload -> 'amount_sen', 'method', 'self_reported'), null);
  perform private.notify(v_actor, 'payment_submitted', v_bill_id, v_id, v_payload);
  return v_id;
end;
$$;

create function public.admin_record_payment(
  p_obligation_id uuid, p_note text, p_receipt_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_owner uuid;
  v_bill_id uuid;
  v_id uuid;
  v_payload jsonb;
begin
  if p_note is null or btrim(p_note) = '' then
    raise exception 'SETARA_REASON_REQUIRED' using errcode = 'P0001';
  end if;
  select o.occupant_id, o.bill_id into v_owner, v_bill_id
    from public.obligations o where o.id = p_obligation_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_receipt_path is not null
     and (p_receipt_path not like v_owner::text || '/%'
          or not private.object_exists('receipts', p_receipt_path)) then
    raise exception 'SETARA_FILE_MISSING' using errcode = 'P0001';
  end if;

  v_id := private.insert_payment(p_obligation_id, 'admin_recorded', v_actor, p_receipt_path, p_note);

  select jsonb_build_object('category_code', c.code, 'category_name', c.name,
           'amount_sen', p.amount_sen, 'note', p_note)
    into v_payload
    from public.payments p
    join public.bills b on b.id = v_bill_id
    join public.bill_categories c on c.code = b.category_code
   where p.id = v_id;

  perform private.audit(v_actor, 'payment.recorded', 'payments', v_id::text, null,
    jsonb_build_object('obligation_id', p_obligation_id,
      'amount_sen', v_payload -> 'amount_sen', 'method', 'admin_recorded'), p_note);
  perform private.notify(v_owner, 'payment_recorded', v_bill_id, v_id, v_payload);
  return v_id;
end;
$$;

create function public.reset_payment(p_payment_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_pay public.payments;
  v_owner uuid;
  v_bill_id uuid;
  v_payload jsonb;
begin
  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'SETARA_REASON_REQUIRED' using errcode = 'P0001';
  end if;
  select * into v_pay from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_pay.voided_at is not null then
    raise exception 'SETARA_ALREADY_VOIDED' using errcode = 'P0001';
  end if;

  update public.payments set voided_at = now(), voided_by = v_actor where id = p_payment_id;
  update public.payment_details set void_reason = p_reason where payment_id = p_payment_id;

  select o.occupant_id, o.bill_id into v_owner, v_bill_id
    from public.obligations o where o.id = v_pay.obligation_id;
  select jsonb_build_object('category_code', c.code, 'category_name', c.name,
           'amount_sen', v_pay.amount_sen, 'reason', p_reason)
    into v_payload
    from public.bills b
    join public.bill_categories c on c.code = b.category_code
   where b.id = v_bill_id;

  perform private.audit(v_actor, 'payment.reset', 'payments', p_payment_id::text, null,
    jsonb_build_object('obligation_id', v_pay.obligation_id,
      'amount_sen', v_pay.amount_sen, 'method', v_pay.method), p_reason);
  perform private.notify(v_owner, 'payment_reset', v_bill_id, p_payment_id, v_payload);
end;
$$;

revoke execute on function
  private.insert_payment(uuid, text, uuid, text, text),
  public.submit_payment(uuid, text),
  public.admin_record_payment(uuid, text, text),
  public.reset_payment(uuid, text)
  from public, anon;

grant execute on function
  public.submit_payment(uuid, text),
  public.admin_record_payment(uuid, text, text),
  public.reset_payment(uuid, text)
  to authenticated, service_role;
