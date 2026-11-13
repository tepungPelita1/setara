# Setara — Database Schema Design

**Date:** 2026-11-13
**Status:** Draft for approval
**Source requirements:** `docs/PRD.md` v1.1 (section numbers below refer to it)
**Visual design:** `DESIGN.md` (not affected by this doc)

## 1. Intent

Setara needs its first database: the tables, access rules, functions, scheduled jobs and storage buckets behind every screen in the PRD. It will be the first migration in `supabase/migrations/`.

The schema must make the PRD's money and trust rules **impossible to break from the client**, not just unlikely to be broken:
- shares are calculated once, in integer sen, by the database;
- a payment can't be submitted twice, or for someone else;
- nothing financial is ever deleted or silently overwritten;
- receipts are readable only by their owner and by admins.

The app runs on the web (mobile and desktop browsers) and as an installed PWA. Both are the same Next.js app on the same database, so this schema has no client-specific parts.

## 2. Goals, non-goals, anti-goals

**Goals**
- Model the four bill categories, monthly bills, per-occupant obligations and payment submissions, with full history.
- Enforce every permission in PRD §3 and §17 with Row Level Security (RLS) and server-side functions.
- Generate bills and notifications automatically with `pg_cron`.
- Be testable with pgTAP (allocation, rounding, RLS, status derivation).

**Non-goals** (PRD §19)
- Partial payments, credits, surplus carried forward, proration, per-bill exclusions.
- Multiple houses.
- Email of any kind.
- Importing history from before go-live. The app starts clean (decided 2026-11-13).

**Anti-goals** (would make this a failure even if it works)
- A client can write to a table directly and skip validation or audit.
- A housemate can see another housemate's receipt by guessing a URL or path.
- A stored status that drifts from reality, for example "Belum Bayar" after the deadline has passed.
- Money stored or computed as floating point.

## 3. Constraints

- Supabase Cloud, **free plan**, Singapore region. Local development uses `supabase start` (Postgres 17).
- Next.js 16 Server Actions call the database with the **user's session** (anon key + cookies). The service-role key is used only in a few admin Server Actions that must call the Supabase Auth admin API.
- `pg_cron` runs in **UTC**. All business dates are in **Asia/Kuala_Lumpur** (UTC+8, no DST).
- Money is `bigint` sen everywhere (CLAUDE.md).
- Auth is username + password. A username `ali` becomes `ali@setara.internal` in Supabase Auth, and self-signup is off (PRD §4, §20).

## 4. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| **A** | Bill → obligation (one per occupant, amount frozen) → payment submissions (history kept, voided on reset). Status derived in a view. All writes through Postgres functions. | More tables and functions. Matches the PRD exactly: history is preserved, rules live in one place. | **Chosen** (user, 2026-11-13) |
| B | One `bill_shares` row per occupant with mutable status and receipt columns | Simplest. But a reset overwrites the original submission, so history survives only as JSON in the audit log, which breaks PRD §9.4 and §14. | Rejected |
| C | Double-entry ledger (charges and payments as entries, balances summed) | Most flexible (partial payments, credits), but all that flexibility is out of scope, and the matrix becomes harder to query. | Rejected |

A second decision sits inside A: **how clients write**. Clients get **SELECT only**. Every insert, update and void goes through a `security definer` Postgres function (called as Supabase RPC) that checks permissions, writes the data and writes the audit entry in one transaction. Direct table writes with RLS insert/update policies were rejected, because the audit entry and multi-row changes (obligations for a whole bill) would then rely on the client calling things in the right order.

## 5. Schema overview

```
auth.users ──1:1── occupants
bill_categories (sewa, wifi, air, elektrik — config)
   └── bills (one per category per billing month)
         └── obligations (one per occupant per bill; amount frozen)
               └── payments (each submission; ≤1 active, voided ones kept)
                     └── payment_details (receipt path, notes, void reason — private)
payment_recipient (single row: house head's QR + account)
notifications (per occupant, in-app)
audit_log (append-only)
```

Schemas:
- `public` holds the tables, views and RPC functions that the API exposes.
- `private` holds internal helpers that the API does not expose (allocation math, date helpers, the daily job).

## 6. Tables

All tables have RLS enabled. `created_at timestamptz not null default now()` is implied where useful. All ids are `uuid default gen_random_uuid()` unless stated otherwise.

### 6.1 `occupants`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | `references auth.users(id) on delete restrict` |
| `username` | text unique not null | `check (username ~ '^[a-z0-9_.]{3,20}$')`, always lowercase |
| `full_name` | text not null | |
| `phone` | text null | |
| `is_admin` | boolean not null default false | |
| `is_active` | boolean not null default true | |
| `joined_on` | date not null default current_date | |
| `left_on` | date null | |
| `display_order` | int generated always as identity | Sets the matrix row order and the avatar colour (`DESIGN.md` `colors.occupant[(display_order-1) % 8]`) |
| `must_change_password` | boolean not null default true | Checked by the authenticated layout. If true, the app redirects to the "change password" screen. |
| `updated_at` | timestamptz | |

### 6.2 `bill_categories`
| Column | Type | Notes |
|---|---|---|
| `code` | text PK | `sewa`, `wifi`, `air`, `elektrik` (seeded; no create/delete in the app) |
| `name` | text not null | Malay label: "Sewa Rumah", "WiFi", "Air", "Elektrik" |
| `kind` | text not null | `check (kind in ('fixed','variable'))` |
| `billing_day` | smallint not null | 1–31 |
| `due_day` | smallint not null | 1–31 |
| `default_amount_sen` | bigint null | `> 0`. Required when `kind = 'fixed'`, null when variable (check constraint). |
| `sort_order` | smallint not null | Column order in the matrix |
| `updated_at` | timestamptz | |

**Date rules** (implemented in `private.bill_dates(category, month)`):
- billing date = `make_date(y, m, least(billing_day, days_in_month))`;
- due date = the first date on or after the billing date whose day is `least(due_day, days_in_that_month)`. If `due_day < billing_day`, the due date falls in the next month.

### 6.3 `bills`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `category_code` | text FK → bill_categories | |
| `billing_month` | date not null | Always the 1st of the month (`check (extract(day from billing_month) = 1)`) |
| `billed_on` | date not null | |
| `due_date` | date not null | Deadline is **23:59:59 MYT** on this date |
| `total_sen` | bigint null | `> 0`. **Null = "Menunggu jumlah"** |
| `occupant_count` | int null | Number of obligations created |
| `share_sen` | bigint null | Per-person amount |
| `surplus_sen` | bigint generated stored | `share_sen * occupant_count - total_sen` (null while pending) |
| `statement_path` | text null | Object path in the `bill-statements` bucket |
| `locked_at` | timestamptz null | Set by the first payment submission. Once set, the amount can't change (PRD §7.4). Stays set even if that payment is later voided. |
| `created_by` | uuid null FK → occupants | Null means it was created by the scheduled job |
| `updated_at` | timestamptz | |

Constraints:
- `unique (category_code, billing_month)`;
- `total_sen`, `occupant_count` and `share_sen` are either all null or all non-null.

### 6.4 `obligations`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `bill_id` | uuid FK → bills `on delete restrict` | |
| `occupant_id` | uuid FK → occupants | |
| `amount_sen` | bigint not null | `> 0`. Frozen copy of `bills.share_sen` |

Constraint: `unique (bill_id, occupant_id)`.

Obligations are created for **every occupant who is active** at the moment the bill gets its amount: on generation for fixed bills, or when the admin enters the amount for variable bills. They are never edited once the bill is locked.

### 6.5 `payments` (public facts; readable by all occupants)
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `obligation_id` | uuid FK → obligations | |
| `amount_sen` | bigint not null | Equals the obligation amount (no partial payments) |
| `method` | text not null | `check (method in ('self_reported','admin_recorded'))` |
| `submitted_by` | uuid FK → occupants | The occupant, or the admin who recorded it |
| `submitted_at` | timestamptz not null default now() | |
| `voided_at` | timestamptz null | Set when an admin resets the payment |
| `voided_by` | uuid null FK → occupants | |

Constraints:
- **partial unique index** `on payments (obligation_id) where voided_at is null`, so an obligation has at most one active payment (duplicate prevention);
- `voided_at` and `voided_by` are both null or both set.

### 6.6 `payment_details` (private; owner and admins only)
| Column | Type | Notes |
|---|---|---|
| `payment_id` | uuid PK FK → payments | |
| `receipt_path` | text null | Object path in `receipts`. Required when `method = 'self_reported'` (enforced in `submit_payment`). |
| `note` | text null | Admin's reason when recording on behalf (required for `admin_recorded`) |
| `void_reason` | text null | Admin's reason for a reset (required when voided) |

This is split from `payments` because RLS works per row, not per column. Everyone may see *that* Abu paid on 3 Nov, but only Abu and the admins may see *what he uploaded* and *why it was reset* (PRD §11.2).

### 6.7 `payment_recipient` (single row)
| Column | Type | Notes |
|---|---|---|
| `id` | boolean PK default true | `check (id)`, which allows only one row |
| `occupant_id` | uuid null FK → occupants | **The house head** (ketua rumah). Must be an active admin, enforced in `set_payment_recipient`. |
| `qr_path` | text null | Object path in `house-assets`. The app treats it as required before payments can be shown. |
| `account_name` | text null | |
| `bank_name` | text null | |
| `account_number` | text null | |
| `updated_at`, `updated_by` | | |

### 6.8 `notifications`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `occupant_id` | uuid FK → occupants | Recipient |
| `kind` | text not null | `new_bill`, `bill_needs_amount` (admins only), `deadline_soon`, `overdue`, `payment_submitted`, `payment_reset`, `payment_recorded` |
| `bill_id` | uuid null FK | |
| `payment_id` | uuid null FK | |
| `payload` | jsonb not null default '{}' | Values the UI needs to render the Malay text (amount, bill name, reason) |
| `read_at` | timestamptz null | |
| `created_at` | timestamptz | |

Partial unique index `on (occupant_id, kind, bill_id) where kind in ('deadline_soon','overdue','new_bill','bill_needs_amount')`, so the daily job can re-run safely (`on conflict do nothing`).

### 6.9 `audit_log` (append-only)
| Column | Type | Notes |
|---|---|---|
| `id` | bigint identity PK | |
| `at` | timestamptz not null default now() | |
| `actor_id` | uuid null FK → occupants | Null means the scheduled job |
| `action` | text not null | For example `bill.amount_set`, `payment.submitted`, `payment.reset`, `occupant.created`, `occupant.password_reset`, `occupant.admin_granted` |
| `entity` | text not null | Table name |
| `entity_id` | text not null | |
| `old_value` | jsonb null | |
| `new_value` | jsonb null | |
| `reason` | text null | |

A `before update or delete` trigger raises an exception, so the log stays append-only even for the service role.

## 7. Derived views

Both views are created `with (security_invoker = true)`, so the caller's RLS applies.

**`obligation_status`**: one row per obligation, joined to its bill, its category and its active payment (if any).
- `status`:
  - `'paid'` if an active payment exists;
  - else `'overdue'` if `now() > private.deadline_at(due_date)`;
  - else `'unpaid'`.
- `paid_late`: `submitted_at > deadline_at(due_date)`.
- `deadline_at(d)` = `((d + 1)::timestamp at time zone 'Asia/Kuala_Lumpur')`, i.e. the start of the next day in MYT.
- Status is **never stored**, so it can't go stale (PRD §10).

**`bill_summary`**: one row per bill.
- `paid_count`, `obligation_count`, `collected_sen`, `outstanding_sen`, `overdue_count`.
- An `is_pending` flag for "Menunggu jumlah".

These two views feed the matrix, the occupant dashboard and the admin dashboard. Month filtering is a plain `where billing_month = $1`.

## 8. Access rules (RLS)

Predicate functions (`security definer`, `stable`). They live in **`public`**, because RLS policies run as the querying role and that role has no access to `private`:
- `public.is_active_occupant()`: the caller is in `occupants` and `is_active`.
- `public.is_admin()`: the caller is active and `is_admin`.

| Table | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| occupants | active occupants: all rows (including inactive ones, for history) | none (RPC only) |
| bill_categories, bills, obligations, payments, payment_recipient | active occupants | none |
| payment_details | owner of the obligation, or admin | none |
| notifications | own rows only | none |
| audit_log | admin | none |

The role `anon` gets nothing at all. The role `authenticated` gets `select` on the tables and views above and **no** insert, update or delete grants, so a table write fails at the privilege check before RLS is even consulted.

## 9. Functions (RPC)

All functions are `security definer`, `set search_path = ''`, and owned by `postgres`. Each one:
1. checks that the caller is an active occupant (and an admin where marked);
2. validates its inputs;
3. writes the data;
4. writes the `audit_log` entry and notifications in the same transaction.

Errors are raised with a stable error code (for example `SETARA_ALREADY_PAID`), which the app maps to Malay messages.

| Function | Who | Does |
|---|---|---|
| `submit_payment(obligation_id, receipt_path)` | the obligation's owner | Checks that the bill has an amount, that there is no active payment, and that `receipt_path` exists in `storage.objects` (bucket `receipts`, under the caller's folder). Inserts `payments` (`self_reported`) + `payment_details`. Sets `bills.locked_at` if null. Notifies the payer (`payment_submitted`). |
| `admin_record_payment(obligation_id, note, receipt_path null)` | admin | Same as above, with `method = 'admin_recorded'`. A note is required and a receipt is optional. Notifies the occupant (`payment_recorded`). The admin may record on **their own** obligation. That is how the **house head**, logged in as themselves (always an admin), records their own share, since there is no transfer receipt. On the house head's own bills the app shows "Rekod bayaran saya" instead of the QR. |
| `reset_payment(payment_id, reason)` | admin | Sets `voided_at` and `voided_by`, and stores `void_reason`. The row is kept. Notifies the occupant (`payment_reset`, with the reason). Status falls back to Belum Bayar or Lewat automatically. |
| `set_bill_amount(bill_id, total_sen, due_date null, statement_path null)` | admin | Rejected if `locked_at` is set. Computes `share_sen = private.allocate_share(total, n)` with n = active occupants. Replaces the bill's obligations (safe, because an unlocked bill has no payments). Notifies all active occupants (`new_bill`). |
| `set_bill_statement(bill_id, statement_path)` | admin | Attach or replace the original statement. Allowed even when locked. |
| `set_bill_due_date(bill_id, due_date)` | admin | Allowed even when locked. Audited. |
| `create_bill_now(category_code, billing_month default current MYT month)` | admin | The manual "Cipta bil bulan ini sekarang" button. It calls the same `private.generate_bill(category, month, actor)` as the scheduled job, and does nothing if the bill already exists. |
| `update_category(code, billing_day, due_day, default_amount_sen)` | admin | Affects future bills only. |
| `set_payment_recipient(occupant_id, qr_path, account_name, bank_name, account_number)` | admin | `occupant_id` must be an active admin. |
| `update_occupant(id, full_name, phone, joined_on, left_on)` | admin | |
| `set_occupant_admin(id, is_admin)` | admin | Rejects removing the **last** admin, or removing admin rights from the current **house head** (change the recipient first). |
| `set_occupant_active(id, is_active)` | admin | Rejects deactivating yourself, the last admin, or the current house head. On deactivate, it also deletes the user's rows in `auth.sessions` (session revoke). Existing obligations stay. |
| `mark_notifications_read(ids uuid[])` | own | |

**Service-role-only functions** (`grant execute` to `service_role` only), called from admin Server Actions next to the Supabase Auth admin API:
- `svc_create_occupant(actor_id, user_id, username, full_name, phone, is_admin)`: inserts the `occupants` row after `auth.admin.createUser({ email: username@setara.internal, password: temp, email_confirm: true })`.
- `svc_log(actor_id, action, entity, entity_id, reason)`: audit for actions that happen only in Supabase Auth, such as a password reset by an admin.
- `svc_password_changed(user_id)`: clears `must_change_password` after the user sets their own password.

Every Server Action that uses the service role first checks `is_admin` with the **user's** session. The temporary password is generated server-side and shown to the admin once.

### Allocation

```sql
-- private.allocate_share(total_sen bigint, n int) returns bigint immutable
select ((total_sen + n * 10 - 1) / (n * 10)) * 10;   -- ceil to 10 sen
```

`surplus_sen` follows from the generated column. Worked example: 24005 sen ÷ 8 → share 3010, collected 24080, surplus 75 (PRD §8).

## 10. Scheduled job

One `pg_cron` job, `setara-daily`, runs `'5 16 * * *'` (16:05 UTC = 00:05 MYT) and calls `private.run_daily_jobs()`, which uses today's date in MYT:

1. **Generate bills.** For each category, if this month's billing date is ≤ today and no bill exists for this month, call `private.generate_bill`.
   - Fixed bill: the amount comes from `default_amount_sen`, obligations are created, and `new_bill` goes to all active occupants.
   - Variable bill: a placeholder with `total_sen = null` is created, and `bill_needs_amount` goes to admins.
   - Catch-up is limited to the **current month**. A missed day self-heals the next day, and go-live simply creates the current month's bills on the first run (matching the "start clean" decision).
2. **Deadline soon.** Unpaid obligations whose due date is between today and today + 3 get `deadline_soon`.
3. **Overdue.** Unpaid obligations whose due date is before today get `overdue`.

Steps 2 and 3 are idempotent through the unique index.

`private.run_daily_jobs(p_today date)` takes an optional date, so pgTAP can test month ends and February without waiting for the clock.

## 11. Storage

All buckets are **private**. Files are read through signed URLs created server-side with the user's session, which means storage RLS applies. Signed URLs expire after 5 minutes.

| Bucket | Path | Read | Upload | Limits |
|---|---|---|---|---|
| `receipts` | `{occupant_id}/{uuid}.{ext}` | the folder owner or an admin | the folder owner (own folder only) or an admin (any folder, for on-behalf records) | JPG, PNG, WebP, PDF; 5 MB |
| `bill-statements` | `{bill_id}/{uuid}.{ext}` | active occupants | admin | PDF, JPG, PNG, WebP; 10 MB |
| `house-assets` | `recipient/qr-{uuid}.{ext}` | active occupants | admin | JPG, PNG, WebP; 2 MB |

Objects are never updated or deleted by the app (there are no update or delete policies). A receipt uploaded but never submitted, for example when the form was abandoned, stays as an orphan file. Cleaning those up is out of scope.

The Android share target (PRD §9.2) is a route handler. It receives the shared file, uploads it to the caller's `receipts` folder with the user's session, and redirects to the payment form with the path attached. No schema change is needed.

## 12. Realtime

Add `payments` and `notifications` to the `supabase_realtime` publication. Realtime `postgres_changes` respects RLS:
- every occupant receives payment inserts and voids, so the matrix updates live;
- each occupant receives only their own notifications.

`payment_details` is **not** published.

## 13. Auth configuration

- `supabase/config.toml`: set `[auth] enable_signup = false` and keep `[auth.email] enable_confirmations = false`. Apply the same settings in the cloud dashboard.
- **Session expiry:** the PRD asks for sessions that "expire after a long period without use". Supabase's inactivity timeout may not be configurable on the free plan. If it isn't, sessions last until logout or until an admin revokes them. **To verify before go-live**, along with the pause policy already noted in PRD §20.

## 14. Seed data and first admin

- `supabase/seed.sql` (local dev only) contains:
  - the 4 categories with placeholder config: Sewa RM1,200 (bill 1st, due 7th); WiFi RM120 (bill 1st, due 15th); Air and Elektrik variable (bill 10th, due 20th);
  - an empty `payment_recipient` row;
  - local test users created through `auth.users` inserts.
- **Production first admin**: a one-off script `scripts/create-first-admin.ts` (service role, run once from a laptop) creates the auth user and calls `svc_create_occupant(null, ...)`. Category values are then set by the admin in the app.

## 15. Migrations, types and tests

- Migrations, in order:
  1. `…_extensions_and_schemas.sql`
  2. `…_tables.sql`
  3. `…_views.sql`
  4. `…_rls.sql`
  5. `…_functions.sql`
  6. `…_storage.sql`
  7. `…_cron_and_realtime.sql`
- Types: `supabase gen types typescript --local > src/lib/supabase/database.types.ts`, and both `createClient` factories become typed.
- **pgTAP** (`supabase/tests/*.sql`, run with `supabase test db`), minimum cases:
  - `allocate_share`: exact division, rounding up (24005/8 → 3010), a single occupant, and large amounts;
  - date rules: billing day 31 in February, `due_day < billing_day` rolls into the next month;
  - status: the MYT boundary (23:59:59 on the due date is unpaid, 00:00:00 the next day is overdue), and paid-late;
  - `submit_payment`: success; a duplicate is rejected; someone else's obligation is rejected; a missing receipt object is rejected; the bill gets locked;
  - `reset_payment`: the row is kept, the status reverts, and a new submission is allowed;
  - `set_bill_amount`: rejected when locked;
  - RLS: an occupant can't read another's `payment_details`, can't insert into any table directly, and can't call admin functions; `anon` reads nothing;
  - audit_log: update and delete are rejected;
  - `run_daily_jobs`: idempotent when run twice on the same date.
- Vitest is not involved here. It covers app-side formatting later.

## 16. Left to the builder

- Exact SQL, index choices beyond those named, error-code names, and the notification `payload` shape.
- Whether views are joined in SQL or assembled in the Server Component, as long as status comes from `obligation_status`.
- How the Server Actions map RPC error codes to Malay messages.
- Placeholder seed values.
