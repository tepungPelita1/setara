# Setara — Development Roadmap

**Date:** 2026-11-13
**Inputs:** `docs/PRD.md` v1.1 · `DESIGN.md` · `docs/superpowers/specs/2026-11-13-database-schema-design.md`

Each phase ends with something that runs and can be tested on its own. A phase gets its own detailed plan in `docs/superpowers/plans/` when we reach it. Phases marked **needs design** get a short design pass first, because the PRD and DESIGN.md don't settle every screen-level decision.

| # | Phase | Delivers | Depends on | Status |
|---|---|---|---|---|
| 0 | **Repo baseline** | First commit of the scaffold and docs on `main`, then work on feature branches | — | Inside Phase 1 plan (Task 0) |
| 1 | **Database** | All tables, views, RLS, RPC functions, storage buckets, the daily cron job, seed data and generated TS types, covered by pgTAP tests | 0 | **Plan ready**: `2026-11-13-phase-1-database.md` |
| 2 | **Auth & accounts** | Username + password login (`<username>@setara.internal`), forced password change, admin creates occupants and resets passwords (service-role Server Actions), route protection, logout, first-admin script used for real | 1 | Plan next |
| 3 | **UI foundation** | `shadcn init` (style `luma`, base `base`), DESIGN.md tokens in `globals.css`, status Badge variants, app shell (bottom tab bar / desktop sidebar), RM and date formatters (Vitest), a design-system page to check the look. Removes `SupabaseStatus`. | 2 | Plan next |
| 4 | **Occupant screens** | *Utama* (what I owe next), *Rumah* (8×4 matrix + detail drawer, month picker), *Sejarah*, *Profil* (theme toggle, change password), live updates via Realtime | 3 | **Needs design** (mockups for Rumah, Sejarah, Profil) |
| 5 | **Payment flow** | Pay screen (QR + account details), receipt upload with in-browser compression, submit, in-app notification inbox; "Rekod bayaran saya" for the house head | 4 | **Needs design** (pay screen) |
| 6 | **Admin (`Urus`)** | Occupant management, bill category config, entering variable amounts + statement upload, "Cipta bil bulan ini sekarang", recipient QR, reset / record-on-behalf, admin dashboard, audit log viewer | 5 | **Needs design** (admin screens are a DESIGN.md Known Gap) |
| 7 | **PWA** | `app/manifest.ts`, icons, Serwist service worker, offline fallback page, `useOffline` banner, Android share target into the pay form | 5 | Plan next |
| 8 | **Go-live** | Supabase Cloud project (Singapore), migrations pushed, auth settings, Dockerfile (`standalone`), Dokploy + Cloudflare Tunnel, first admin created, checks on the free-plan pause policy and session expiry, real category amounts entered | 6, 7 | Plan next |

## Order and why

- **Database first**: every screen reads from it, and the money and privacy rules live there, so they get tested before any UI exists.
- **Auth before UI**: every screen needs a logged-in occupant, and RLS needs a real session.
- **Occupant screens before admin**: they're used most and drive the shared components (matrix, drawer, badges). Admin screens then reuse them.
- **PWA after the payment flow**: the share target needs the pay form to exist.

## Out of scope for the whole roadmap

Everything in PRD §19 (email, push, partial payments, imports, proration, multiple houses).
