-- Fixes from the whole-branch review.
-- 1. Re-entering an amount on an unlocked bill now replaces its new_bill notifications,
--    so occupants see the corrected amount and nobody keeps one for a bill they no longer owe.
-- 2. svc_password_reset: the server calls it after an admin resets a password, to force a
--    change at next login and sign the user out everywhere (PRD 4.2, 4.3).

create or replace function private.create_obligations(p_bill_id uuid, p_total_sen bigint)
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
  -- Notifications are not records of money, so replacing stale ones is not an overwrite.
  delete from public.notifications where bill_id = p_bill_id and kind = 'new_bill';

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

create function public.svc_password_reset(p_actor_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.occupants set must_change_password = true, updated_at = now() where id = p_user_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  -- Refresh tokens cascade from sessions, so this signs the user out everywhere.
  delete from auth.sessions where user_id = p_user_id;
  perform private.audit(p_actor_id, 'occupant.password_reset', 'occupants', p_user_id::text,
    null, null, null);
end;
$$;

revoke execute on function public.svc_password_reset(uuid, uuid) from public, anon, authenticated;
grant execute on function public.svc_password_reset(uuid, uuid) to service_role;
