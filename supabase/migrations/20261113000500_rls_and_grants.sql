-- Row level security, grants and caller guards (spec section 8).
-- Clients may only SELECT; every write goes through security definer RPCs.
-- There are deliberately no insert/update/delete policies or grants: a direct write
-- fails at the privilege check (42501) before RLS is consulted.

-- Default privileges: objects created by postgres from now on are not reachable by client roles.
-- Functions: PUBLIC's execute comes from the global default, which a per-schema revoke cannot
-- remove, so revoke it globally. anon/authenticated grants come from per-schema defaults.
-- Every RPC must be granted explicitly.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

-- RLS predicates. They live in public because policies run as the querying role,
-- which has no usage on schema private.
create function public.is_active_occupant()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select o.is_active from public.occupants o where o.id = (select auth.uid())),
    false
  );
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select o.is_active and o.is_admin from public.occupants o where o.id = (select auth.uid())),
    false
  );
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_active_occupant(), public.is_admin()
  to authenticated, service_role;

-- Caller guards, called from inside later security definer RPCs.
create function private.require_occupant()
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not public.is_active_occupant() then
    raise exception 'SETARA_NOT_OCCUPANT' using errcode = 'P0001';
  end if;
  return auth.uid();
end;
$$;

create function private.require_admin()
returns uuid
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'SETARA_NOT_ADMIN' using errcode = 'P0001';
  end if;
  return auth.uid();
end;
$$;

-- Table grants: select only, authenticated only (views count as tables here).
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant select on
  public.occupants, public.bill_categories, public.bills, public.obligations,
  public.payments, public.payment_details, public.payment_recipient,
  public.notifications, public.audit_log,
  public.obligation_status, public.bill_summary
  to authenticated;

alter table public.occupants enable row level security;
alter table public.bill_categories enable row level security;
alter table public.bills enable row level security;
alter table public.obligations enable row level security;
alter table public.payments enable row level security;
alter table public.payment_details enable row level security;
alter table public.payment_recipient enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

create policy occupants_select on public.occupants
  for select to authenticated using ((select public.is_active_occupant()));
create policy bill_categories_select on public.bill_categories
  for select to authenticated using ((select public.is_active_occupant()));
create policy bills_select on public.bills
  for select to authenticated using ((select public.is_active_occupant()));
create policy obligations_select on public.obligations
  for select to authenticated using ((select public.is_active_occupant()));
create policy payments_select on public.payments
  for select to authenticated using ((select public.is_active_occupant()));
create policy payment_recipient_select on public.payment_recipient
  for select to authenticated using ((select public.is_active_occupant()));

create policy payment_details_select on public.payment_details
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1
      from public.payments p
      join public.obligations o on o.id = p.obligation_id
      where p.id = payment_details.payment_id
        and o.occupant_id = (select auth.uid())
    )
  );

create policy notifications_select on public.notifications
  for select to authenticated
  using (occupant_id = (select auth.uid()) and (select public.is_active_occupant()));

create policy audit_log_select on public.audit_log
  for select to authenticated using ((select public.is_admin()));
