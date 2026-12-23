-- Core tables, constraints and the append-only audit log (spec section 6).
-- RLS, policies and grants are added in a later migration.

create table public.occupants (
  id uuid primary key references auth.users (id) on delete restrict,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  full_name text not null,
  phone text null,
  is_admin boolean not null default false,
  is_active boolean not null default true,
  joined_on date not null default current_date,
  left_on date null,
  display_order int generated always as identity,
  must_change_password boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.bill_categories (
  code text primary key,
  name text not null,
  kind text not null check (kind in ('fixed', 'variable')),
  billing_day smallint not null check (billing_day between 1 and 31),
  due_day smallint not null check (due_day between 1 and 31),
  default_amount_sen bigint null check (default_amount_sen > 0),
  sort_order smallint not null,
  updated_at timestamptz not null default now(),
  constraint bill_categories_fixed_amount check (
    (kind = 'fixed' and default_amount_sen is not null)
    or (kind = 'variable' and default_amount_sen is null)
  )
);

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  category_code text not null references public.bill_categories (code),
  billing_month date not null check (extract(day from billing_month) = 1),
  billed_on date not null,
  due_date date not null,
  total_sen bigint null check (total_sen > 0),
  occupant_count int null,
  share_sen bigint null,
  surplus_sen bigint generated always as (share_sen * occupant_count - total_sen) stored,
  statement_path text null,
  locked_at timestamptz null,
  created_by uuid null references public.occupants (id),
  updated_at timestamptz not null default now(),
  constraint bills_category_month_key unique (category_code, billing_month),
  constraint bills_amount_all_or_none check (
    (total_sen is null and occupant_count is null and share_sen is null)
    or (total_sen is not null and occupant_count is not null and share_sen is not null)
  )
);

create table public.obligations (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id) on delete restrict,
  occupant_id uuid not null references public.occupants (id),
  amount_sen bigint not null check (amount_sen > 0),
  constraint obligations_bill_occupant_key unique (bill_id, occupant_id)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  obligation_id uuid not null references public.obligations (id),
  amount_sen bigint not null,
  method text not null check (method in ('self_reported', 'admin_recorded')),
  submitted_by uuid not null references public.occupants (id),
  submitted_at timestamptz not null default now(),
  voided_at timestamptz null,
  voided_by uuid null references public.occupants (id),
  constraint payments_void_pair check ((voided_at is null) = (voided_by is null))
);

create unique index payments_one_active_per_obligation
  on public.payments (obligation_id) where voided_at is null;

create table public.payment_details (
  payment_id uuid primary key references public.payments (id),
  receipt_path text null,
  note text null,
  void_reason text null
);

create table public.payment_recipient (
  id boolean primary key default true check (id),
  occupant_id uuid null references public.occupants (id),
  qr_path text null,
  account_name text null,
  bank_name text null,
  account_number text null,
  updated_at timestamptz not null default now(),
  updated_by uuid null references public.occupants (id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  occupant_id uuid not null references public.occupants (id),
  kind text not null check (kind in (
    'new_bill', 'bill_needs_amount', 'deadline_soon', 'overdue',
    'payment_submitted', 'payment_reset', 'payment_recorded'
  )),
  bill_id uuid null references public.bills (id),
  payment_id uuid null references public.payments (id),
  payload jsonb not null default '{}',
  read_at timestamptz null,
  created_at timestamptz not null default now()
);

create unique index notifications_dedupe
  on public.notifications (occupant_id, kind, bill_id)
  where kind in ('deadline_soon', 'overdue', 'new_bill', 'bill_needs_amount');

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid null references public.occupants (id),
  action text not null,
  entity text not null,
  entity_id text not null,
  old_value jsonb null,
  new_value jsonb null,
  reason text null
);

create function private.audit_log_immutable()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only' using errcode = 'P0001';
end;
$$;

create trigger audit_log_immutable
  before update or delete on public.audit_log
  for each row execute function private.audit_log_immutable();
