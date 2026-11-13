# Phase 1 — Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Setara's complete Supabase database (tables, views, RLS, RPC functions, storage buckets, the daily cron job, seed data and generated TypeScript types), proven by pgTAP tests.

**Architecture:** Clients get SELECT only. Every write goes through a `security definer` function that checks permissions, writes data, and writes audit and notification rows in one transaction. Payment status is derived in views at read time, never stored. Internal helpers live in a `private` schema that the API does not expose.

**Tech Stack:** Supabase CLI 2.121 (local Postgres 17), pgTAP via `supabase test db`, `pg_cron`, Supabase Storage, Supabase Realtime, `@supabase/ssr` 0.12, Next.js 16 / TypeScript.

**Spec:** `docs/superpowers/specs/2026-11-13-database-schema-design.md` (read it first). Requirements: `docs/PRD.md` v1.1.

## Global Constraints

- Money is `bigint` sen in every column, parameter and return value. Never `numeric`, `real` or `float`.
- Business time zone is `'Asia/Kuala_Lumpur'`. `pg_cron` runs in UTC.
- Every function is either `security definer` or `security invoker`, written explicitly, with `set search_path = ''`. All object names are schema-qualified (`public.bills`, `auth.uid()`).
- RPC functions live in `public`, and so do the two RLS predicates `public.is_active_occupant()` and `public.is_admin()`. All other helpers live in `private`, and `usage on schema private` is granted to no client role.
- Roles: `anon` gets nothing on any table, view or function. `authenticated` gets `select` on tables and views, plus `execute` on the user RPCs only. The `svc_*` functions are `execute` for `service_role` only.
- Errors: `raise exception '<CODE>' using errcode = 'P0001'`. Codes, exactly: `SETARA_NOT_OCCUPANT`, `SETARA_NOT_ADMIN`, `SETARA_NOT_OWNER`, `SETARA_NOT_FOUND`, `SETARA_BILL_PENDING`, `SETARA_BILL_LOCKED`, `SETARA_ALREADY_PAID`, `SETARA_ALREADY_VOIDED`, `SETARA_FILE_MISSING`, `SETARA_INVALID_AMOUNT`, `SETARA_INVALID_DATE`, `SETARA_INVALID_MONTH`, `SETARA_REASON_REQUIRED`, `SETARA_NO_OCCUPANTS`, `SETARA_LAST_ADMIN`, `SETARA_IS_RECIPIENT`, `SETARA_RECIPIENT_NOT_ADMIN`, `SETARA_SELF_DEACTIVATE`.
- Amount bounds: `1 ≤ total_sen ≤ 100000000` (RM1,000,000). Anything outside is `SETARA_INVALID_AMOUNT`.
- Share formula, exactly: `((total_sen + n*10 - 1) / (n*10)) * 10`.
- Deadline instant: `((due_date + 1)::timestamp at time zone 'Asia/Kuala_Lumpur')`. A payment is overdue when `now() >=` that instant.
- Code, comments and commits are in English. The category `name` values are Malay: "Sewa Rumah", "WiFi", "Air", "Elektrik".
- Do not edit or strip `AGENTS.md`. Don't add Edge Functions.
- Migration files use the exact names given in each task (the timestamp prefixes fix the order).

## Review Focus

1. **No active occupants** when a bill gets its amount (everyone deactivated, or a fresh database). Expected: `SETARA_NO_OCCUPANTS`, never a division by zero or a bill with 0 obligations. *Owned by Task 7.*
2. **Receipt path in someone else's folder**, or a path that doesn't exist, passed to `submit_payment`. Expected: `SETARA_FILE_MISSING`, and no payment created. *Owned by Task 8.*
3. **Double submit** (two taps, or two tabs). Expected: the second call fails with `SETARA_ALREADY_PAID`, not a raw unique-violation error, and exactly one active payment exists. *Owned by Task 8.*
4. **A deactivated occupant's session is still valid** (access token not yet expired). Expected: every RPC rejects with `SETARA_NOT_OCCUPANT`, and SELECTs return no rows. *Owned by Task 5 and Task 9.*
5. **Month-end and February dates** (billing day 31, due day earlier than billing day). Expected: the dates clamp to the last day of the month and roll into the next month, and the daily job is idempotent. *Owned by Tasks 3 and 10.*

---

## File Structure

```
supabase/
  config.toml                                   # modify: enable_signup = false
  migrations/
    20261113000100_extensions_and_schemas.sql   # Task 1
    20261113000200_tables.sql                   # Task 2
    20261113000300_private_helpers.sql          # Task 3
    20261113000400_views.sql                    # Task 4
    20261113000500_rls_and_grants.sql           # Task 5
    20261113000600_storage.sql                  # Task 6
    20261113000700_bill_functions.sql           # Task 7
    20261113000800_payment_functions.sql        # Task 8
    20261113000900_occupant_functions.sql       # Task 9
    20261113001000_daily_job_cron_realtime.sql  # Task 10
  seed.sql                                      # Task 11
  tests/
    000_setup_helpers.sql      # Tasks 1–2: tests.* helper functions (runs first, alphabetical)
    010_schema_test.sql        # Task 1
    020_tables_test.sql        # Task 2
    030_helpers_test.sql       # Task 3
    040_views_test.sql         # Task 4
    050_rls_test.sql           # Task 5
    060_storage_test.sql       # Task 6
    070_bill_functions_test.sql
    080_payment_functions_test.sql
    090_occupant_functions_test.sql
    100_daily_job_test.sql
scripts/create-first-admin.mjs                  # Task 11
src/lib/supabase/database.types.ts              # Task 11 (generated)
src/lib/supabase/client.ts, server.ts           # Task 11: add <Database> generic
CLAUDE.md                                       # Task 11: commands + state
```

Every test file has this shape:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(N);
-- assertions
select * from finish();
rollback;
```

Run all tests with `supabase test db`. Re-apply migrations with `supabase db reset`. Both need `supabase start` and Docker Desktop running.

---

### Task 0: Repo baseline

**Files:** none created. Git only.

- [ ] **Step 1: Confirm secrets are ignored.** Run `git check-ignore .env.local`. Expected output: `.env.local`.
- [ ] **Step 2: Rename the branch.** Run `git branch -m master main`. `main` is the PR base named in CLAUDE.md.
- [ ] **Step 3: Review what will be committed.** Run `git add -A && git status --short`. Expected: no `.env.local`, no `.next/`, no `node_modules/`.
- [ ] **Step 4: Commit.** `git commit -m "chore: scaffold Next.js 16 + Supabase with PRD, DESIGN and schema spec"`
- [ ] **Step 5: Branch for this phase.** `git switch -c feat/database`

---

### Task 1: Extensions, schemas, auth config, test harness

**Files:**
- Create: `supabase/migrations/20261113000100_extensions_and_schemas.sql`
- Create: `supabase/tests/000_setup_helpers.sql`, `supabase/tests/010_schema_test.sql`
- Modify: `supabase/config.toml` (`[auth]` section, line ~177: `enable_signup = false`)

**Interfaces:**
- Produces:
  - schema `private`;
  - extension `pg_cron`;
  - test helpers `tests.authenticate_as(p_user_id uuid) returns void` (sets `role` = `authenticated` and `request.jwt.claims` = `{"sub": p_user_id, "role": "authenticated"}` via `set_config(..., true)`);
  - `tests.authenticate_service() returns void` (role `service_role`);
  - `tests.clear_authentication() returns void` (role back to `postgres`, claims cleared).

- [ ] **Step 1: Write the failing test.** `010_schema_test.sql`, plan 4:

```sql
select has_schema('private');
select has_extension('pg_cron');
select ok(not has_schema_privilege('authenticated', 'private', 'usage'), 'authenticated cannot use private');
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon cannot use private');
```

- [ ] **Step 2: Run it.** `supabase test db`. Expected: FAIL on `has_schema('private')`.
- [ ] **Step 3: Write the migration.** `create extension if not exists pg_cron;` and `create schema private;`, then `revoke all on schema private from public, anon, authenticated;`.
- [ ] **Step 4: Write the helpers.** `000_setup_helpers.sql` has **no** `begin`/`rollback`. It runs `create extension if not exists pgtap with schema extensions;` and `create schema if not exists tests;`, creates the three helper functions, and ends with `select plan(1); select pass('test helpers loaded'); select * from finish();`.
- [ ] **Step 5: Turn off self-signup.** In `supabase/config.toml`, set `[auth] enable_signup = false`. Leave `[auth.email] enable_confirmations = false` as it is.
- [ ] **Step 6: Reset and run.** `supabase db reset && supabase test db`. Expected: PASS (2 files).
- [ ] **Step 7: Commit.** `git commit -am "feat(db): private schema, pg_cron, pgTAP harness, disable signup"` (add the new files first).

---

### Task 2: Tables, constraints, append-only audit log

**Files:**
- Create: `supabase/migrations/20261113000200_tables.sql`, `supabase/tests/020_tables_test.sql`
- Modify: `supabase/tests/000_setup_helpers.sql`

**Interfaces:**
- Consumes: the `tests.*` helpers from Task 1.
- Produces: the tables `public.occupants`, `public.bill_categories`, `public.bills`, `public.obligations`, `public.payments`, `public.payment_details`, `public.payment_recipient`, `public.notifications`, `public.audit_log`. Columns, types, checks and unique indexes are exactly as spec §6 (6.1–6.9), including `payment_recipient.occupant_id`.
- Produces: the test helper `tests.create_occupant(p_username text, p_is_admin boolean default false, p_is_active boolean default true) returns uuid`. It inserts into `auth.users (id, email, aud, role, instance_id)` with email `p_username || '@setara.internal'`, then inserts into `public.occupants`.
- Produces: the trigger function `private.audit_log_immutable()`, wired as `before update or delete on public.audit_log`, which raises `'audit_log is append-only'`.

- [ ] **Step 1: Write the failing tests.** `020_tables_test.sql`:
  - `has_table` for all 9 tables.
  - `col_type_is('public','bills','total_sen','bigint')`, and the same for `obligations.amount_sen`, `payments.amount_sen` and `bill_categories.default_amount_sen`.
  - `throws_ok` inserting an occupant with username `'Ali'` (uppercase) → check violation `23514`.
  - `throws_ok` inserting a bill with `billing_month = '2026-11-02'` → `23514`.
  - `throws_ok` inserting a bill with `total_sen` set but `share_sen` null → `23514`.
  - `throws_ok` inserting a fixed category with `default_amount_sen` null → `23514`.
  - `throws_ok` inserting a second active payment for the same obligation → `23505`.
  - `lives_ok` inserting a second payment after the first has `voided_at`/`voided_by` set.
  - `throws_ok` inserting a second `payment_recipient` row → `23505` or `23514`.
  - `throws_ok($$update public.audit_log set action = 'x'$$, 'P0001', 'audit_log is append-only')`, and the same for `delete`.
  - `is((select surplus_sen from public.bills where id = …), 75::bigint)` for a bill inserted with total 24005, count 8, share 3010.
- [ ] **Step 2: Run it.** `supabase test db`. Expected: FAIL (tables missing).
- [ ] **Step 3: Write the tables migration** per spec §6. `surplus_sen bigint generated always as (share_sen * occupant_count - total_sen) stored`.
- [ ] **Step 4: Add `tests.create_occupant` to the helpers file.**
- [ ] **Step 5: Reset and run.** `supabase db reset && supabase test db`. Expected: all PASS.
- [ ] **Step 6: Commit.** `git commit -m "feat(db): core tables, constraints and append-only audit log"`

---

### Task 3: Pure helpers (allocation, dates, status)

**Files:**
- Create: `supabase/migrations/20261113000300_private_helpers.sql`, `supabase/tests/030_helpers_test.sql`

**Interfaces:**
- Produces:
  - `private.allocate_share(p_total_sen bigint, p_count int) returns bigint immutable`. Raises `SETARA_INVALID_AMOUNT` when the total is out of bounds, and `SETARA_NO_OCCUPANTS` when `p_count < 1`.
  - `private.bill_dates(p_billing_day int, p_due_day int, p_month date) returns table (billed_on date, due_date date) immutable` (rules in spec §6.2).
  - `private.deadline_at(p_due_date date) returns timestamptz stable`.
  - `private.today_myt() returns date stable` = `(now() at time zone 'Asia/Kuala_Lumpur')::date`.
  - `private.month_start(p_day date) returns date immutable` = `date_trunc('month', p_day)::date`.
  - `private.obligation_state(p_due_date date, p_paid_at timestamptz, p_at timestamptz) returns text stable`: returns `'paid'` if `p_paid_at` is not null, `'overdue'` if `p_at >= deadline_at(p_due_date)`, otherwise `'unpaid'`.

- [ ] **Step 1: Write the failing tests.** `030_helpers_test.sql`:

```sql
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
```

- [ ] **Step 2: Run it.** `supabase test db`. Expected: FAIL (functions missing).
- [ ] **Step 3: Write the helpers migration** with the signatures above. `bill_dates` clamps with `least(day, extract(day from (date_trunc('month', m) + interval '1 month - 1 day'))::int)`, and if the clamped due date in the billing month is before `billed_on`, it uses the next month's clamped due day.
- [ ] **Step 4: Reset and run.** `supabase db reset && supabase test db`. Expected: all PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): allocation, date and status helpers"`

---

### Task 4: Status and summary views

**Files:**
- Create: `supabase/migrations/20261113000400_views.sql`, `supabase/tests/040_views_test.sql`

**Interfaces:**
- Consumes: `private.obligation_state`, `private.deadline_at`.
- Produces: `public.obligation_status` (`with (security_invoker = true)`), with columns `obligation_id, bill_id, occupant_id, amount_sen, category_code, billing_month, due_date, payment_id, submitted_at, method, status text, paid_late boolean`. It joins only the **active** payment (`voided_at is null`).
- Produces: `public.bill_summary` (`with (security_invoker = true)`), with columns `bill_id, category_code, billing_month, billed_on, due_date, total_sen, share_sen, occupant_count, surplus_sen, statement_path, locked_at, is_pending boolean, obligation_count int, paid_count int, overdue_count int, collected_sen bigint, outstanding_sen bigint`. For a pending bill, the counts are 0 and the sums are 0.

- [ ] **Step 1: Write the failing tests.** `040_views_test.sql`. As `postgres`, fixture: 3 occupants, one bill (`due_date` = `current_date - 30`, share 3010), 3 obligations, one active payment, one voided payment on the second obligation.
  - `obligation_status` returns statuses `{paid, overdue, overdue}`, which shows a voided payment counts as unpaid.
  - `paid_late` is true when `submitted_at` is after the deadline.
  - `bill_summary` gives `paid_count = 1`, `overdue_count = 2`, `collected_sen = 3010`, `outstanding_sen = 6020`.
  - A pending bill (`total_sen` null, no obligations) shows `is_pending = true`, `obligation_count = 0`, `collected_sen = 0`.
  - `is((select reloptions from pg_class where relname = 'obligation_status'), '{security_invoker=true}')`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the views migration.** Status is `private.obligation_state(b.due_date, p.submitted_at, now())`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): derived obligation_status and bill_summary views"`

---

### Task 5: RLS, grants, caller guards

**Files:**
- Create: `supabase/migrations/20261113000500_rls_and_grants.sql`, `supabase/tests/050_rls_test.sql`

**Interfaces:**
- Produces:
  - `public.is_active_occupant() returns boolean stable security definer`;
  - `public.is_admin() returns boolean stable security definer`;
  - `private.require_occupant() returns uuid` (returns `auth.uid()`, or raises `SETARA_NOT_OCCUPANT` if the caller is not an active occupant);
  - `private.require_admin() returns uuid` (raises `SETARA_NOT_ADMIN`).
- The RLS policies are those in spec §8.
- The two predicates live in **`public`**, not `private`. RLS policies run as the querying role, so a policy that called a `private` function would need `usage` on `private`, which Task 1 forbids. They reveal only facts about the caller, and the app can use them too (for example, to show the `Urus` tab). Grant `execute` on them to `authenticated`, and revoke it from `anon`.

- [ ] **Step 1: Write the failing tests.** `050_rls_test.sql`. Fixture: admin `amin`, occupants `ali` and `abu`, inactive `old`; one bill with obligations for ali and abu; an active payment by ali with `payment_details`; a notification for ali; one audit row.
  - As `ali`: `select count(*) from public.bills` = 1, and `public.occupants` = 4 (inactive included).
  - As `ali`: `payment_details` count = 1 (own), and as `abu`: `payment_details` count = 0.
  - As `abu`: `notifications` count = 0, and `audit_log` count = 0.
  - As `amin`: `payment_details` count = 1, and `audit_log` count = 1.
  - As `old` (inactive): `bills` count = 0.
  - As `ali`: `throws_ok($$insert into public.payments(...) values (...)$$, '42501')`, and the same for `update public.bills set total_sen = 1` and `delete from public.obligations`.
  - As `anon` (`set local role anon`): `throws_ok($$select * from public.bills$$, '42501')`.
  - As `ali`: `throws_ok($$select private.require_admin()$$, 'P0001', 'SETARA_NOT_ADMIN')`. Call it through a tiny test-only `security definer` wrapper created in the test, because `ali` can't call `private.*` directly.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration.** `alter table … enable row level security` on all 9 tables. `revoke all … from anon, authenticated`. `grant select` on the tables and both views to `authenticated`. Write the policies from spec §8 using `(select public.is_active_occupant())` and `(select public.is_admin())`, wrapped in `select` so they are evaluated once per statement. `payment_details` checks ownership through `obligations.occupant_id = auth.uid()`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): row level security, grants and caller guards"`

---

### Task 6: Storage buckets and policies

**Files:**
- Create: `supabase/migrations/20261113000600_storage.sql`, `supabase/tests/060_storage_test.sql`

**Interfaces:**
- Produces: the buckets `receipts`, `bill-statements` and `house-assets`, all `public = false`, with `file_size_limit` 5242880 / 10485760 / 2097152 and `allowed_mime_types` as in spec §11. Policies on `storage.objects` are per spec §11. They use `(storage.foldername(name))[1]` for the owner folder. There are no update or delete policies.
- Produces: `private.object_exists(p_bucket text, p_path text) returns boolean stable security definer` (used by Tasks 7–9).

- [ ] **Step 1: Write the failing tests.** `060_storage_test.sql`. Fixture: `ali`, `abu`, admin `amin`. As `postgres`, insert `storage.objects` rows `receipts/<ali>/a.png` and `bill-statements/<bill>/s.pdf`.
  - `results_eq` on `storage.buckets` (id, public) gives three rows, all `false`.
  - As `abu`: `select count(*) from storage.objects where bucket_id = 'receipts'` = 0. As `ali`: 1. As `amin`: 1.
  - As `abu`: `bill-statements` count = 1.
  - As `abu`: `throws_ok` on inserting `receipts/<ali>/x.png` → `42501`, and `lives_ok` on inserting `receipts/<abu>/x.png`.
  - As `ali`: `throws_ok` on inserting into `bill-statements` → `42501`.
  - `ok(private.object_exists('receipts', '<ali>/a.png'))`, and `ok(not private.object_exists('receipts', '<ali>/nope.png'))`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration.** Insert into `storage.buckets`, then create the policies with `create policy … on storage.objects`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): private storage buckets with owner/admin policies"`

---

### Task 7: Bill functions (generation, amounts, audit and notify core)

**Files:**
- Create: `supabase/migrations/20261113000700_bill_functions.sql`, `supabase/tests/070_bill_functions_test.sql`

**Interfaces:**
- Consumes: `private.allocate_share`, `private.bill_dates`, `private.today_myt`, `private.month_start`, `private.require_admin`, `private.object_exists`.
- Produces (private):
  - `private.audit(p_actor_id uuid, p_action text, p_entity text, p_entity_id text, p_old jsonb, p_new jsonb, p_reason text) returns void`;
  - `private.notify(p_occupant_id uuid, p_kind text, p_bill_id uuid, p_payment_id uuid, p_payload jsonb) returns void` (`on conflict do nothing`);
  - `private.create_obligations(p_bill_id uuid, p_total_sen bigint) returns void`. It deletes the bill's existing obligations, counts the active occupants (raising `SETARA_NO_OCCUPANTS` when there are none), sets `total_sen`, `occupant_count` and `share_sen`, inserts one obligation per active occupant, and sends `new_bill` to each.
  - `private.generate_bill(p_category_code text, p_month date, p_actor_id uuid) returns uuid`. It returns the existing bill id if one exists for that category and month. A fixed bill gets `create_obligations(default_amount_sen)`. A variable bill becomes a placeholder, and `bill_needs_amount` goes to each active admin. Audit action `bill.created`.
- Produces (public RPC, `authenticated`):
  - `public.create_bill_now(p_category_code text, p_billing_month date default null) returns uuid`. A null month means the current MYT month. Only the current or the next month is allowed, otherwise `SETARA_INVALID_MONTH`.
  - `public.set_bill_amount(p_bill_id uuid, p_total_sen bigint, p_due_date date default null, p_statement_path text default null) returns void`. It raises `SETARA_BILL_LOCKED` if the bill is locked, validates the statement through `object_exists('bill-statements', …)` and the `{bill_id}/` prefix, and records audit action `bill.amount_set` with old and new totals.
  - `public.set_bill_statement(p_bill_id uuid, p_statement_path text) returns void` (`SETARA_FILE_MISSING`).
  - `public.set_bill_due_date(p_bill_id uuid, p_due_date date) returns void`. `p_due_date < billed_on` raises `SETARA_INVALID_DATE`.
  - `public.update_category(p_code text, p_billing_day int, p_due_day int, p_default_amount_sen bigint default null) returns void`. Days must be 1–31 (`SETARA_INVALID_DATE`). A fixed category requires an amount (`SETARA_INVALID_AMOUNT`).

- [ ] **Step 1: Write the failing tests.** `070_bill_functions_test.sql`. Fixture: admin `amin`, occupants `ali`, `abu`, inactive `old`; the 4 categories inserted as in Task 11's seed values.
  - As `amin`: `create_bill_now('sewa')` gives a bill with `total_sen = 120000`, `occupant_count = 3`, `share_sen = 40000`, 3 obligations (none for `old`), and 3 `new_bill` notifications.
  - Calling it again returns the same id, and there is still only 1 bill.
  - As `amin`: `create_bill_now('air')` gives `total_sen` null, 0 obligations, and 1 `bill_needs_amount` notification (for `amin` only).
  - As `amin`: `set_bill_amount(<air>, 24005)` gives share 8010 (3 occupants), surplus 25, and audit action `bill.amount_set`.
  - As `amin`: `create_bill_now('sewa', private.month_start(private.today_myt()) - interval '1 month')` raises `SETARA_INVALID_MONTH`.
  - As `ali`: `create_bill_now('wifi')` raises `SETARA_NOT_ADMIN`.
  - With `bills.locked_at` set on the air bill, `set_bill_amount` raises `SETARA_BILL_LOCKED`.
  - `set_bill_amount(<air>, 0)` raises `SETARA_INVALID_AMOUNT`.
  - **Review Focus 1**: with every non-admin deactivated *and* `amin` deactivated by a direct update, `private.create_obligations(<bill>, 1000)` raises `SETARA_NO_OCCUPANTS`.
  - `set_bill_statement(<air>, '<other-bill>/s.pdf')` raises `SETARA_FILE_MISSING`.
  - `set_bill_due_date(<sewa>, billed_on - 1)` raises `SETARA_INVALID_DATE`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration** with the signatures above. Revoke `execute` on all of them from `public, anon`, and grant the public RPCs to `authenticated`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): bill generation, amount entry and category config RPCs"`

---

### Task 8: Payment functions

**Files:**
- Create: `supabase/migrations/20261113000800_payment_functions.sql`, `supabase/tests/080_payment_functions_test.sql`

**Interfaces:**
- Consumes: `private.audit`, `private.notify`, `private.require_occupant`, `private.require_admin`, `private.object_exists`.
- Produces:
  - `private.insert_payment(p_obligation_id uuid, p_method text, p_actor_id uuid, p_receipt_path text, p_note text) returns uuid`. It raises `SETARA_BILL_PENDING` if the bill has no amount, inserts into `payments` and `payment_details`, sets `bills.locked_at = coalesce(locked_at, now())`, and maps `unique_violation` to `SETARA_ALREADY_PAID`.
  - `public.submit_payment(p_obligation_id uuid, p_receipt_path text) returns uuid`. The caller must own the obligation (`SETARA_NOT_OWNER`). The path must start with `auth.uid()::text || '/'` and exist in `receipts` (`SETARA_FILE_MISSING`). Audit action `payment.submitted`, and the payer gets `payment_submitted`.
  - `public.admin_record_payment(p_obligation_id uuid, p_note text, p_receipt_path text default null) returns uuid`. It is admin only, and an empty or blank note raises `SETARA_REASON_REQUIRED`. An optional receipt must exist under the **obligation owner's** folder. The admin's own obligation is allowed. Audit action `payment.recorded`, and the owner gets `payment_recorded`.
  - `public.reset_payment(p_payment_id uuid, p_reason text) returns void`. It is admin only, a blank reason raises `SETARA_REASON_REQUIRED`, and an already voided payment raises `SETARA_ALREADY_VOIDED`. It sets `voided_at`, `voided_by` and `payment_details.void_reason`. Audit action `payment.reset`, and the owner gets `payment_reset` with `{"reason": …}` in the payload.

- [ ] **Step 1: Write the failing tests.** `080_payment_functions_test.sql`. Fixture: admin `amin`, occupants `ali`, `abu`; a sewa bill created through `create_bill_now`; a receipt object `receipts/<ali>/r.png` inserted as `postgres`.
  - As `ali`: `submit_payment(<ali obligation>, '<ali>/r.png')` returns an id. `obligation_status.status` for ali becomes `'paid'`, `bills.locked_at` is not null, there is audit row `payment.submitted`, and ali has a `payment_submitted` notification.
  - **Review Focus 3**: a second `submit_payment` on the same obligation raises `SETARA_ALREADY_PAID`, and there is exactly 1 active payment.
  - As `abu`: `submit_payment(<ali obligation>, …)` raises `SETARA_NOT_OWNER`.
  - **Review Focus 2**: as `abu`, `submit_payment(<abu obligation>, '<ali>/r.png')` raises `SETARA_FILE_MISSING` (another person's folder), and so does `'<abu>/missing.png'`.
  - As `amin`: `reset_payment(<p>, '')` raises `SETARA_REASON_REQUIRED`. `reset_payment(<p>, 'Resit salah')` keeps the row (count of payments for the obligation = 1, `voided_at` not null), the status goes back to `'unpaid'` or `'overdue'`, and ali gets a `payment_reset` notification whose payload has reason `'Resit salah'`.
  - Calling `reset_payment` again raises `SETARA_ALREADY_VOIDED`.
  - As `ali`, after the reset: a new `submit_payment` succeeds, and there are 2 payment rows, 1 active.
  - As `amin`: `admin_record_payment(<amin own obligation>, 'Ketua rumah — bayaran sendiri')` succeeds with `method = 'admin_recorded'` and `payment_details.receipt_path` null.
  - As `ali`: `admin_record_payment(…)` raises `SETARA_NOT_ADMIN`.
  - On a pending (variable) bill obligation, which can't exist, check that `private.insert_payment` on a bill with null total raises `SETARA_BILL_PENDING`. Fixture the obligation by a direct insert.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration** with the signatures above, plus the grants.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): submit, record and reset payment RPCs"`

---

### Task 9: Occupant, recipient, notification and service-role functions

**Files:**
- Create: `supabase/migrations/20261113000900_occupant_functions.sql`, `supabase/tests/090_occupant_functions_test.sql`

**Interfaces:**
- Consumes: `private.audit`, `private.require_occupant`, `private.require_admin`, `private.object_exists`.
- Produces (`authenticated`):
  - `public.set_payment_recipient(p_occupant_id uuid, p_qr_path text, p_account_name text, p_bank_name text, p_account_number text) returns void`. The occupant must be an active admin (`SETARA_RECIPIENT_NOT_ADMIN`). The QR must exist in `house-assets` (`SETARA_FILE_MISSING`). It upserts the single row, and records audit action `recipient.updated`.
  - `public.update_occupant(p_id uuid, p_full_name text, p_phone text, p_joined_on date, p_left_on date) returns void` (`SETARA_INVALID_DATE` if `left_on < joined_on`).
  - `public.set_occupant_admin(p_id uuid, p_is_admin boolean) returns void` (`SETARA_LAST_ADMIN`, `SETARA_IS_RECIPIENT`).
  - `public.set_occupant_active(p_id uuid, p_is_active boolean) returns void`. It raises `SETARA_SELF_DEACTIVATE`, `SETARA_LAST_ADMIN` or `SETARA_IS_RECIPIENT`. On deactivate it runs `delete from auth.sessions where user_id = p_id`.
  - `public.mark_notifications_read(p_ids uuid[]) returns int`. It updates only the caller's rows where `read_at` is null, and returns the count.
- Produces (`service_role` only):
  - `public.svc_create_occupant(p_actor_id uuid, p_user_id uuid, p_username text, p_full_name text, p_phone text, p_is_admin boolean) returns void` (audit action `occupant.created`; `p_actor_id` may be null for the first admin);
  - `public.svc_log(p_actor_id uuid, p_action text, p_entity text, p_entity_id text, p_reason text) returns void`;
  - `public.svc_password_changed(p_user_id uuid) returns void`, which sets `must_change_password = false`.

- [ ] **Step 1: Write the failing tests.** `090_occupant_functions_test.sql`. Fixture: admin `amin` (the only admin), occupants `ali`, `abu`; a QR object `house-assets/recipient/qr-1.png`.
  - As `amin`: `set_payment_recipient(<ali>, …)` raises `SETARA_RECIPIENT_NOT_ADMIN`. `set_payment_recipient(<amin>, 'recipient/qr-1.png', …)` succeeds.
  - As `amin`: `set_occupant_admin(<amin>, false)` raises `SETARA_LAST_ADMIN`. After `set_occupant_admin(<ali>, true)`, calling `set_occupant_admin(<amin>, false)` raises `SETARA_IS_RECIPIENT`.
  - As `amin`: `set_occupant_active(<amin>, false)` raises `SETARA_SELF_DEACTIVATE`. `set_occupant_active(<abu>, false)` succeeds, and `auth.sessions` for abu is empty (insert one session row in the fixture first).
  - **Review Focus 4**: as `abu` after deactivation, `submit_payment(<abu obligation>, …)` raises `SETARA_NOT_OCCUPANT`, and `select count(*) from public.bills` = 0.
  - As `ali`: `mark_notifications_read(array[<ali n1>, <abu n1>])` returns 1, and abu's notification stays unread.
  - As `ali`: `throws_ok($$select public.svc_password_changed(…)$$, '42501')`. As `service_role`: `svc_create_occupant(null, <new uid>, 'siti', 'Siti Aminah', null, false)` creates the row with `must_change_password = true` and audit action `occupant.created`.
  - As `anon`: `throws_ok($$select public.mark_notifications_read('{}')$$, '42501')`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration** with the signatures above. Revoke `execute` on `svc_*` from `public, anon, authenticated`, and grant it to `service_role`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): occupant, recipient, notification and service-role RPCs"`

---

### Task 10: Daily job, cron schedule, Realtime

**Files:**
- Create: `supabase/migrations/20261113001000_daily_job_cron_realtime.sql`, `supabase/tests/100_daily_job_test.sql`

**Interfaces:**
- Consumes: `private.generate_bill`, `private.bill_dates`, `private.notify`, `private.month_start`, `private.today_myt`.
- Produces: `private.run_daily_jobs(p_today date default null) returns jsonb`, which returns `{"bills_created": int, "deadline_soon": int, "overdue": int}` and uses `coalesce(p_today, private.today_myt())`. The steps are those in spec §10. Bills are created only for `month_start(p_today)` when that month's `billed_on <= p_today`.
- Produces: the cron job `setara-daily` with schedule `'5 16 * * *'` and command `select private.run_daily_jobs();`.
- Produces: `public.payments` and `public.notifications` in the `supabase_realtime` publication.

- [ ] **Step 1: Write the failing tests.** `100_daily_job_test.sql`. Fixture: admin `amin`, occupant `ali`; categories sewa (fixed, day 1, due 7), air (variable, day 10, due 20).
  - `private.run_daily_jobs('2026-11-05')` returns `{"bills_created": 1, "deadline_soon": 2, "overdue": 0}`. Only sewa is created (air's billing day is the 10th), and sewa is due 2026-11-07, within 3 days, for ali and amin.
  - Running it again with the same date returns `{"bills_created": 0, "deadline_soon": 0, "overdue": 0}`, and there is still 1 bill. **Review Focus 5**: idempotent.
  - `run_daily_jobs('2026-11-08')` returns `overdue = 2`, and a second run returns `overdue = 0`.
  - `run_daily_jobs('2026-11-10')` creates the air placeholder (`bills_created = 1`), and amin gets 1 `bill_needs_amount`.
  - **Review Focus 5**: with sewa's `billing_day` set to 31, `run_daily_jobs('2027-02-28')` creates the February bill with `billed_on = '2027-02-28'`.
  - `is((select schedule from cron.job where jobname = 'setara-daily'), '5 16 * * *')`.
  - `ok(exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'payments'))`, the same for `notifications`, and `ok(not exists(…tablename = 'payment_details'))`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Write the migration.** Use `select cron.schedule('setara-daily', '5 16 * * *', $$select private.run_daily_jobs();$$);` and `alter publication supabase_realtime add table public.payments, public.notifications;`.
- [ ] **Step 4: Reset and run.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(db): daily bill/reminder job on pg_cron and realtime publication"`

---

### Task 11: Seed, generated types, typed clients, first-admin script

**Files:**
- Create: `supabase/seed.sql`, `scripts/create-first-admin.mjs`, `src/lib/supabase/database.types.ts` (generated)
- Modify: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts` (`createBrowserClient<Database>` and `createServerClient<Database>`), `CLAUDE.md`, `README.md`

**Interfaces:**
- Consumes: every table and the RPCs above.
- Produces: `import type { Database } from "@/lib/supabase/database.types"`, which later phases use for typed `.rpc()` calls.

- [ ] **Step 1: Write the seed.** Categories:
  - `('sewa','Sewa Rumah','fixed',1,7,120000,1)`
  - `('wifi','WiFi','fixed',1,15,12000,2)`
  - `('air','Air','variable',10,20,null,3)`
  - `('elektrik','Elektrik','variable',10,20,null,4)`

  Then `insert into public.payment_recipient default values`. Local users go into `auth.users` with `crypt('password123', gen_salt('bf'))`, `email_confirmed_at = now()`, an `auth.identities` row, and an `occupants` row: `amin` (admin), `ali`, `abu`, `siti`, all with `must_change_password = false`. Add a comment that these are local-dev only.
- [ ] **Step 2: Reset and check the seed.** Run `supabase db reset`. Expected: completes without errors. Then `supabase test db`. Expected: all PASS (tests don't depend on the seed).
- [ ] **Step 3: Generate types.** `supabase gen types typescript --local > src/lib/supabase/database.types.ts`. Expected: the file contains `submit_payment` and `obligation_status`.
- [ ] **Step 4: Type both client factories** with `<Database>`.
- [ ] **Step 5: Write the first-admin script.** `scripts/create-first-admin.mjs` reads `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_USERNAME`, `ADMIN_FULL_NAME` and `ADMIN_TEMP_PASSWORD` from env. It calls `auth.admin.createUser({ email: `${username}@setara.internal`, password, email_confirm: true })`, then `.rpc('svc_create_occupant', { p_actor_id: null, p_user_id, p_username, p_full_name, p_phone: null, p_is_admin: true })`. It prints the username and exits non-zero on any error.
- [ ] **Step 6: Try the script locally.** Run it with the local service key from `supabase status` and username `testadmin`. Expected: it prints `testadmin`, and `select is_admin from occupants where username = 'testadmin'` returns `t`.
- [ ] **Step 7: Typecheck and lint.** `npx tsc --noEmit && npm run lint`. Expected: no errors.
- [ ] **Step 8: Update docs.**
  - CLAUDE.md "Commands": add `supabase test db` (pgTAP) and the types command.
  - CLAUDE.md "Domain invariants": replace "schema is not designed yet" with "Schema lives in `supabase/migrations/`; clients are SELECT-only, writes go through RPCs in `public`, helpers in `private`; error codes `SETARA_*`".
  - CLAUDE.md "Current state": Phase 1 done.
  - README "Struktur": add `supabase/tests/` and `scripts/`.
- [ ] **Step 9: Commit.** `git commit -m "feat(db): seed data, generated types, typed clients and first-admin script"`

---

## Done when

- `supabase db reset && supabase test db` passes from a clean start.
- `npx tsc --noEmit` and `npm run lint` pass.
- Every function in spec §9, table in §6, view in §7, bucket in §11, the cron job in §10 and the publication in §12 exist, and each is covered by at least one test above.
