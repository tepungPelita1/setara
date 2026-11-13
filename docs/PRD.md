# PRD — Setara
## Shared House Rent & Utility Payment Tracker

**Version:** 1.1
**Status:** Requirements finalized
**Last updated:** 2026-11-13
**Product type:** Progressive Web App (PWA), also usable in desktop and mobile browsers
**Users:** 7–8 occupants of one rental house
**Currency:** Malaysian Ringgit (MYR / RM)
**UI language:** Malay

---

# 1. Product Overview

Setara tracks shared household bills among the occupants of one rental house. It covers four bill categories:

1. House Rental (Sewa Rumah)
2. WiFi
3. Water (Air)
4. Electricity (Elektrik)

Each bill has its own billing date, payment deadline, amount and payment status. Bills do not have to arrive on the same date.

All occupants share one transparency dashboard. It shows every household bill, each occupant's payment status, what is still outstanding and how much has been collected this month.

Setara is a tracker, not a payment processor. Money moves outside the app, by bank transfer or DuitNow to the house head. Occupants report their own payments with a receipt.

The main target is mobile, used as an installed PWA. Desktop and mobile browsers must also work fully.

# 2. Product Objectives

1. Keep all rent and utility payment records in one place.
2. Track four bill categories, each with its own billing cycle.
3. Calculate each occupant's share automatically and correctly.
4. Show every occupant's payment status to the whole house.
5. Make payment reporting quick, with no mandatory admin approval.
6. Keep complete, non-destructive payment history.
7. Make outstanding and overdue payments obvious.
8. Replace manual tracking in WhatsApp groups and spreadsheets.

# 3. User Roles & Permissions

## 3.1 Administrator

Any occupant can be given admin rights. More than one admin is allowed. Admins are also occupants, so they have bills to pay like everyone else.

Admins can:
- Create, edit, deactivate and reactivate occupant accounts.
- Reset an occupant's password.
- Assign or revoke admin rights.
- Configure the four bill categories (amounts, billing day, deadline day).
- Enter variable bill amounts and upload the original utility statement.
- Configure the payment recipient (the house head's DuitNow QR and account details).
- View every payment record and every receipt.
- Reset a payment back to unpaid, with a mandatory reason.
- Record a payment on behalf of an occupant (for example, a cash payment), with a mandatory reason.
- View financial summaries and the audit log.

## 3.2 Occupant

Every occupant has an individual account.

Occupants can:
- View their personal dashboard.
- View all household bills and original utility statements.
- View every occupant's payment status and share amount.
- Submit a payment for their own obligations and upload a receipt.
- View their own receipts and payment history.
- Receive in-app notifications.

Occupants cannot:
- Change bill amounts or bill configuration.
- Submit or change payments for another occupant.
- View another occupant's receipts.
- Assign admin rights.
- Delete any financial record.

# 4. Authentication & Accounts

Setara sends **no email** in this release. Login uses a **username and password**.

## 4.1 Account Creation

1. An admin creates the account with a username and a temporary password.
2. The admin gives the temporary password to the occupant directly, in person or by message.
3. At first login, the occupant must set a new password before using the app.

Public self-registration is disabled. The first admin is created by a seed script.

## 4.2 Forgotten Passwords

Occupants cannot reset their own password. An admin sets a new temporary password, and the occupant must change it at the next login. Every reset is written to the audit log.

## 4.3 Sessions

Logging in must not get in the way of daily use.
- Sessions persist, so reopening the installed PWA does not ask for login again.
- Sessions expire securely after a long period without use.
- Users can log out manually.
- Admins can revoke an occupant's sessions.
- Deactivated accounts cannot log in.

# 5. Occupant Management

Occupant fields:
- Full name.
- Username (unique, used for login).
- Contact number (optional).
- Role (admin or occupant).
- Account status (active or inactive).
- Joining date.
- Leaving date (optional).

Occupants are not expected to move in or out often. This release does not handle mid-period joining or leaving specially; there is no proration (see Section 19).
- Deactivating an account does not delete its history.
- A deactivated occupant still owes any obligations that already exist.
- A deactivated occupant is left out of bills created after deactivation.

# 6. Payment Recipient

All payments go to one recipient, the **house head** (ketua rumah). The admin configures:
- **DuitNow QR image** (required).
- Account holder name, bank and account number (optional, shown with a copy button).

The payment screen shows these details next to the amount due.

# 7. Bill Management

| Category | Type | How the monthly bill is created |
|---|---|---|
| House Rental | Fixed | Generated automatically, with the configured amount |
| WiFi | Fixed | Generated automatically, with the configured amount |
| Water | Variable | Created automatically as a placeholder (*Menunggu jumlah*), and the admin fills in the amount |
| Electricity | Variable | Created automatically as a placeholder (*Menunggu jumlah*), and the admin fills in the amount |

## 7.1 Category Configuration

The admin configures each category independently:
- Billing day of month.
- Deadline day of month.
- Monthly amount (fixed bills only).

If the configured day does not exist in a month (for example, the 31st in February), the last day of that month is used.

Changing a configured amount affects only bills generated after the change. Bills that already exist are never modified.

## 7.2 Fixed Bills

On the billing day, the system generates the month's bill with the configured amount and deadline. It also generates every occupant's payment obligation at the same time.

## 7.3 Variable Bills

On the billing day, the system creates a placeholder bill with the status *Menunggu jumlah* (awaiting amount). All occupants can see that the bill exists.

When the statement arrives, the admin:
- Enters the actual amount.
- Uploads the original statement (PDF or image). This is optional, but all occupants can view it once uploaded.
- Confirms or adjusts the deadline.

Each occupant's obligation is generated when the amount is entered.

## 7.4 Amount Lock

Admins can edit a bill's amount until the **first payment is submitted** against it. After that, the amount is locked.

## 7.5 Independent Cycles

Every bill belongs to one category and one billing month and year. Each bill has its own dates, amount and statuses. A bill never inherits another bill's deadline.

# 8. Bill Allocation

Every bill is split equally among the occupants who are active when its obligations are generated.

**Rounding rule:** each share is rounded **up to the nearest 10 sen**. The amount collected beyond the bill total is the **surplus** (*lebihan*). The surplus goes into the house account and is shown on the bill so that everyone can see it. It is not carried forward to later months.

All money is stored as integer sen. In integer arithmetic:

```
share   = ceil(total_sen / (occupants × 10)) × 10
surplus = share × occupants − total_sen
```

Example with 8 occupants:

| Bill | Total | Per person | Collected | Surplus |
|---|---:|---:|---:|---:|
| House Rental | RM1,200.00 | RM150.00 | RM1,200.00 | RM0.00 |
| WiFi | RM120.00 | RM15.00 | RM120.00 | RM0.00 |
| Water | RM80.00 | RM10.00 | RM80.00 | RM0.00 |
| Electricity | RM240.05 | RM30.10 | RM240.80 | RM0.75 |

Each obligation stores its amount at generation time. Later occupant changes never alter existing obligations.

# 9. Payments

## 9.1 Payment Workflow

Setara uses trust-based, self-reported payments.

1. The occupant opens an outstanding bill.
2. The app shows the amount due, the DuitNow QR and the account details.
3. The occupant transfers the money outside the app.
4. The occupant uploads a receipt, either a screenshot, image or PDF. The receipt is **required**.
5. The payment is recorded with the status *Dibayar* immediately. No admin approval is needed.
6. All occupants see the updated status.

Rules:
- One submission per obligation, always for the full amount. **Partial payments are not supported.**
- No transaction reference field.
- An obligation that is already paid cannot be submitted again.
- The app never claims that a payment was verified by a bank. The *Dibayar* status always means "reported by the occupant".

## 9.2 Sharing a Receipt Directly

- **Android:** the installed PWA registers as a share target. An occupant can tap *Share* in a banking app, pick Setara, and land on the payment form with the receipt already attached.
- **iPhone:** iOS does not support PWA share targets. Occupants take a screenshot and upload it.

## 9.3 Receipt Files

- Accepted types: JPG, PNG, WebP and PDF.
- Images are compressed in the browser before upload.
- Maximum size is 5 MB after compression.
- File type and size are checked again on the server.

## 9.4 Admin Corrections

If a submission is wrong (wrong receipt, wrong amount), an admin can **reset it** to unpaid. The status returns to *Belum Bayar*, or *Lewat* if the deadline has passed.
- A reason is required.
- The occupant gets an in-app notification that includes the reason.
- The reset is written to the audit log. The original submission is kept, not deleted.

An admin can also **record a payment on behalf** of an occupant, for example a cash payment. A reason is required, a receipt is optional, and the action is written to the audit log.

## 9.5 Payment Record Contents

Each payment record contains:
- The obligation it pays (bill + occupant).
- Amount.
- Submission date and time.
- Receipt file.
- Who submitted it (the occupant, or an admin acting on their behalf).
- Correction history.

# 10. Payment Statuses

| Status (UI) | Meaning |
|---|---|
| **Belum Bayar** (Unpaid) | No payment submitted, and the deadline has not passed. |
| **Lewat** (Overdue) | No payment submitted, and the deadline has passed. |
| **Dibayar** (Paid, self-reported) | Payment submitted. If it was submitted after the deadline, it also shows a *lewat* marker. |

At bill level, *Menunggu jumlah* means a variable bill whose amount has not been entered yet.

- The deadline ends at **23:59 Malaysia time (Asia/Kuala_Lumpur)** on the deadline date.
- *Lewat* is derived from the deadline and the current time when the page loads, not stored. It can never fall out of date.
- A payment submitted before the deadline never turns *Lewat*.

# 11. Shared Transparency Dashboard

All occupants, including admins, can see:
- All bills for the selected month, with totals, per-person amounts and surplus.
- Every occupant's status for every bill.
- Payment submission dates.
- Total collected and total outstanding.
- Overdue payments.
- Original utility statements.
- Previous months.

## 11.1 Payment Matrix

The dashboard has an occupant × bill matrix. On mobile it is shown in a compact, mobile-friendly form.

| Occupant | Sewa | WiFi | Air | Elektrik |
|---|---|---|---|---|
| Ali | Dibayar | Dibayar | Dibayar | Belum Bayar |
| Abu | Dibayar | Dibayar | Lewat | Belum Bayar |

The matrix updates live when someone submits a payment.

## 11.2 Privacy

- Statuses and amounts are visible to every occupant.
- **Receipts are visible only to their owner and to admins.**
- Original utility statements are visible to every occupant.
- Credentials are never shown.

# 12. Admin Dashboard

The admin dashboard shows, for a selected month:
- Total household expenses.
- Total collected.
- Total outstanding.
- Total surplus.
- Number of occupants fully paid and not fully paid.
- Overdue payments.
- Recent submissions, with quick access to receipts.
- A collection breakdown for each bill.
- Variable bills still *Menunggu jumlah*.

# 13. Occupant Dashboard

The occupant dashboard puts **"what do I need to pay next"** first. It shows:
- Personal outstanding total.
- Bills awaiting payment, sorted by nearest deadline.
- Overdue payments.
- Recently submitted payments.
- Personal payment history.
- The shared household overview (Section 11).

# 14. Monthly Records & History

- Every bill belongs to one month and year.
- Records are never silently overwritten or deleted.
- Users can browse earlier months' bills, statuses and totals.

# 15. Notifications

Notifications are **in-app only** in this release. There is no push, email or SMS.

| Event | Recipient |
|---|---|
| New bill available (fixed bill generated, or variable bill amount entered) | All active occupants |
| Deadline in **3 days** | Occupants who have not paid |
| Payment overdue | Occupant who has not paid |
| Payment submitted | Submitting occupant (confirmation) |
| Payment reset by an admin, with the reason | Affected occupant |
| Payment recorded on their behalf | Affected occupant |

# 16. Progressive Web App

- Installable on Android and iOS, with a manifest and app icons.
- Responsive across phones, tablets and desktops.
- A service worker serves an offline fallback page.
- The app shows a clear indicator when the connection drops. Interrupted navigation retries automatically when the connection returns.
- Submitting payments and changing data require a connection.
- Share target works on Android only (Section 9.2).
- Served over HTTPS.

# 17. Security

- Username and password login, with passwords hashed by the auth provider.
- Role-based access, enforced by **Row Level Security on every table**. The anon key is treated as public.
- All authorization and all financial validation happen on the server.
- Occupants can only submit payments for their own obligations.
- Only admins can change bills, configuration and other occupants' payments.
- Receipts are stored in a private bucket and served through short-lived signed URLs.
- File type and size are validated on upload.
- The service-role key is used only on the server and never reaches the browser.
- Important actions are written to the audit log (Section 18).

# 18. Audit Trail

Logged events:
- Bill created, bill amount entered or changed, bill deadline changed.
- Category configuration changed.
- Payment recipient changed.
- Payment submitted, reset, or recorded on behalf of an occupant.
- Occupant created, deactivated or reactivated, and password reset.
- Admin rights granted or revoked.

Each audit entry records who did it, what they did, the affected record, the previous and new values, the reason (where required) and a timestamp.

Audit entries are append-only. Admins can view them. Nobody can edit or delete them.

# 19. Out of Scope for This Release

- Multiple properties or SaaS features.
- Bank API integration, reconciliation, payment gateway.
- OCR of receipts.
- Email, SMS and web push notifications.
- Partial payments.
- Transaction reference numbers.
- Proration, or special handling for occupants joining or leaving mid-period.
- Excluding an occupant from a specific bill, or any uneven split.
- Carrying the surplus forward to later months.
- Occupants resetting their own password.

# 20. Tech Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript). Server Components for reads, Server Actions for every change, Zod validation on the server. |
| UI | Tailwind CSS v4 + shadcn/ui, lucide icons. The visual direction is defined in `DESIGN.md`. |
| Auth | Supabase Auth, email + password under the hood. The username maps to an internal address (`<username>@setara.internal`) that is never shown. Self-signup and email confirmation are off. Admins create accounts and reset passwords through a server-only action using the service role. A `must_change_password` flag forces a new password at first login. |
| Database | Supabase Postgres. RLS on every table. Allocation runs in a Postgres function in one transaction, using integer sen. |
| Scheduled jobs | `pg_cron`. A daily job generates bills on their billing day and creates deadline reminders and overdue notifications. |
| Storage | Supabase Storage. Two private buckets: `receipts` (owner + admins) and `bill-statements` (all occupants). Files are served through signed URLs. |
| Live updates | Supabase Realtime on payments and notifications. |
| PWA | Built-in `app/manifest.ts`, Serwist service worker (offline fallback, Android share target), Next.js `useOffline`. |
| Hosting | Next.js as a `standalone` Docker image on Dokploy, behind Cloudflare Tunnel. Supabase Cloud on the free plan, in the Singapore region. Local development uses `supabase start`, and the same migrations are pushed to the cloud project. |
| Testing | pgTAP (`supabase test db`) for allocation, rounding and RLS policies. Vitest for small TypeScript logic such as money formatting. No UI tests in this release. |
| Not used | Edge Functions, SMTP, push notifications. |

**To check before go-live:** the Supabase free-plan inactivity pause policy, and whether `pg_cron` activity keeps a project active. If it does not, a small daily ping from the server will.

# 21. Acceptance Criteria

The release is complete when:

1. Admins can create, deactivate and reactivate occupant accounts, and reset passwords. No email is required.
2. A new occupant must set their own password at first login.
3. More than one occupant can hold admin rights.
4. Rental and WiFi bills are generated automatically each month with the configured amount.
5. Water and electricity bills appear automatically as *Menunggu jumlah*. Once the admin enters the amount, obligations are generated and the original statement can be viewed.
6. Each bill has its own billing date and deadline.
7. Shares are equal, rounded up to 10 sen, and the surplus is shown.
8. An occupant can submit a payment with a receipt, and the status becomes *Dibayar* immediately.
9. Partial payments and duplicate submissions are rejected.
10. Unpaid obligations show *Lewat* after 23:59 MYT on the deadline date.
11. Every occupant can see every status and amount, but only their own receipts.
12. Admins can reset a payment, or record one on an occupant's behalf, with a reason, and both actions appear in the audit log.
13. A bill's amount cannot be changed after its first payment.
14. Records from earlier months stay viewable and unchanged.
15. The app is installable as a PWA and usable on mobile and desktop.
16. On Android, a receipt can be shared from a banking app straight into the payment form.

---

**End of document** · Setara PRD v1.1
