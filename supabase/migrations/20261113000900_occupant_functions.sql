-- Occupant, recipient, notification and service-role RPCs (spec sections 6.1, 6.7, 6.8, 6.9, 9).

-- Serialises every change that can remove an admin or move the payment recipient, so the
-- last-admin and recipient guards cannot be raced. The key lives here only.
create function private.lock_admin_roles()
returns void
language sql
security invoker
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtext('setara.admin_roles'));
$$;

create function public.set_payment_recipient(
  p_occupant_id uuid, p_qr_path text, p_account_name text, p_bank_name text, p_account_number text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_target public.occupants%rowtype;
  v_old public.payment_recipient%rowtype;
begin
  perform private.lock_admin_roles();
  select * into v_target from public.occupants where id = p_occupant_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if not (v_target.is_admin and v_target.is_active) then
    raise exception 'SETARA_RECIPIENT_NOT_ADMIN' using errcode = 'P0001';
  end if;
  if p_qr_path is null or p_qr_path not like 'recipient/%'
     or not private.object_exists('house-assets', p_qr_path) then
    raise exception 'SETARA_FILE_MISSING' using errcode = 'P0001';
  end if;

  select * into v_old from public.payment_recipient where id;

  insert into public.payment_recipient
    (id, occupant_id, qr_path, account_name, bank_name, account_number, updated_at, updated_by)
  values (true, p_occupant_id, p_qr_path, p_account_name, p_bank_name, p_account_number, now(), v_actor)
  on conflict (id) do update set
    occupant_id = excluded.occupant_id,
    qr_path = excluded.qr_path,
    account_name = excluded.account_name,
    bank_name = excluded.bank_name,
    account_number = excluded.account_number,
    updated_at = excluded.updated_at,
    updated_by = excluded.updated_by;

  perform private.audit(v_actor, 'recipient.updated', 'payment_recipient', 'true',
    case when v_old.id is null then null else jsonb_build_object(
      'occupant_id', v_old.occupant_id, 'qr_path', v_old.qr_path, 'account_name', v_old.account_name,
      'bank_name', v_old.bank_name, 'account_number', v_old.account_number) end,
    jsonb_build_object('occupant_id', p_occupant_id, 'qr_path', p_qr_path, 'account_name', p_account_name,
      'bank_name', p_bank_name, 'account_number', p_account_number), null);
end;
$$;

create function public.update_occupant(
  p_id uuid, p_full_name text, p_phone text, p_joined_on date, p_left_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_old public.occupants%rowtype;
begin
  select * into v_old from public.occupants where id = p_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if p_left_on is not null and p_left_on < p_joined_on then
    raise exception 'SETARA_INVALID_DATE' using errcode = 'P0001';
  end if;

  update public.occupants
     set full_name = p_full_name, phone = p_phone, joined_on = p_joined_on,
         left_on = p_left_on, updated_at = now()
   where id = p_id;

  perform private.audit(v_actor, 'occupant.updated', 'occupants', p_id::text,
    jsonb_build_object('full_name', v_old.full_name, 'phone', v_old.phone,
      'joined_on', v_old.joined_on, 'left_on', v_old.left_on),
    jsonb_build_object('full_name', p_full_name, 'phone', p_phone,
      'joined_on', p_joined_on, 'left_on', p_left_on), null);
end;
$$;

create function public.set_occupant_admin(p_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_old public.occupants%rowtype;
begin
  perform private.lock_admin_roles();
  select * into v_old from public.occupants where id = p_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_old.is_admin = p_is_admin then
    return;
  end if;

  if not p_is_admin then
    if v_old.is_active and not exists (
      select 1 from public.occupants where is_admin and is_active and id <> p_id
    ) then
      raise exception 'SETARA_LAST_ADMIN' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.payment_recipient where occupant_id = p_id) then
      raise exception 'SETARA_IS_RECIPIENT' using errcode = 'P0001';
    end if;
  end if;

  update public.occupants set is_admin = p_is_admin, updated_at = now() where id = p_id;

  perform private.audit(v_actor,
    case when p_is_admin then 'occupant.admin_granted' else 'occupant.admin_revoked' end,
    'occupants', p_id::text,
    jsonb_build_object('is_admin', v_old.is_admin), jsonb_build_object('is_admin', p_is_admin), null);
end;
$$;

create function public.set_occupant_active(p_id uuid, p_is_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_admin();
  v_old public.occupants%rowtype;
begin
  perform private.lock_admin_roles();
  select * into v_old from public.occupants where id = p_id for update;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_old.is_active = p_is_active then
    return;
  end if;

  if not p_is_active then
    if p_id = v_actor then
      raise exception 'SETARA_SELF_DEACTIVATE' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.payment_recipient where occupant_id = p_id) then
      raise exception 'SETARA_IS_RECIPIENT' using errcode = 'P0001';
    end if;
    if v_old.is_admin and not exists (
      select 1 from public.occupants where is_admin and is_active and id <> p_id
    ) then
      raise exception 'SETARA_LAST_ADMIN' using errcode = 'P0001';
    end if;
  end if;

  update public.occupants set is_active = p_is_active, updated_at = now() where id = p_id;

  if not p_is_active then
    -- Refresh tokens cascade from sessions, so this signs the user out everywhere.
    delete from auth.sessions where user_id = p_id;
  end if;

  perform private.audit(v_actor,
    case when p_is_active then 'occupant.reactivated' else 'occupant.deactivated' end,
    'occupants', p_id::text,
    jsonb_build_object('is_active', v_old.is_active), jsonb_build_object('is_active', p_is_active), null);
end;
$$;

create function public.mark_notifications_read(p_ids uuid[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.require_occupant();
  v_count int;
begin
  update public.notifications
     set read_at = now()
   where occupant_id = v_actor and read_at is null and id = any (coalesce(p_ids, '{}'));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Service-role only functions, called by the server (never by browser clients).

create function public.svc_create_occupant(
  p_actor_id uuid, p_user_id uuid, p_username text, p_full_name text, p_phone text, p_is_admin boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.occupants (id, username, full_name, phone, is_admin)
  values (p_user_id, p_username, p_full_name, p_phone, coalesce(p_is_admin, false));

  perform private.audit(p_actor_id, 'occupant.created', 'occupants', p_user_id::text, null,
    jsonb_build_object('username', p_username, 'full_name', p_full_name, 'phone', p_phone,
      'is_admin', coalesce(p_is_admin, false)), null);
end;
$$;

create function public.svc_log(
  p_actor_id uuid, p_action text, p_entity text, p_entity_id text, p_reason text
)
returns void
language sql
security definer
set search_path = ''
as $$
  select private.audit(p_actor_id, p_action, p_entity, p_entity_id, null, null, p_reason);
$$;

create function public.svc_password_changed(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.occupants set must_change_password = false, updated_at = now() where id = p_user_id;
  if not found then
    raise exception 'SETARA_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform private.audit(p_user_id, 'occupant.password_changed', 'occupants', p_user_id::text, null, null, null);
end;
$$;

revoke execute on function
  public.set_payment_recipient(uuid, text, text, text, text),
  public.update_occupant(uuid, text, text, date, date),
  public.set_occupant_admin(uuid, boolean),
  public.set_occupant_active(uuid, boolean),
  public.mark_notifications_read(uuid[]),
  public.svc_create_occupant(uuid, uuid, text, text, text, boolean),
  public.svc_log(uuid, text, text, text, text),
  public.svc_password_changed(uuid)
  from public, anon, authenticated;

grant execute on function
  public.set_payment_recipient(uuid, text, text, text, text),
  public.update_occupant(uuid, text, text, date, date),
  public.set_occupant_admin(uuid, boolean),
  public.set_occupant_active(uuid, boolean),
  public.mark_notifications_read(uuid[])
  to authenticated, service_role;

grant execute on function
  public.svc_create_occupant(uuid, uuid, text, text, text, boolean),
  public.svc_log(uuid, text, text, text, text),
  public.svc_password_changed(uuid)
  to service_role;
