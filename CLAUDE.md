# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Setara — rent & utility bill management for a shared house (8 residents). **Requirements: `docs/PRD.md` (v1.1) is the source of truth** — read it before building features. **Visual design: `DESIGN.md`** (tokens in frontmatter, rules in Do's/Don'ts and Known Gaps) — read it before building UI.

Next.js 16 App Router frontend, Supabase backend (Postgres + Auth + Storage + Realtime + pg_cron; no Edge Functions). Auth is **username + password for everyone, no email at all** — usernames map to `<username>@setara.internal`, self-signup is off, admins create accounts and reset passwords via service-role Server Actions (PRD §4, §20). Hosting: Next.js `standalone` image on Dokploy + Cloudflare Tunnel; Supabase Cloud free plan, Singapore region (neither set up yet).

User-facing copy is **Malay** (`<html lang="ms">`). Keep new UI strings in Malay; code, comments and commits in English.

## Commands

```bash
npm run dev        # Next.js dev server (Turbopack) -> http://localhost:3000
npm run build      # production build (output: "standalone")
npm run lint       # eslint (flat config, eslint-config-next)
npm run typecheck  # next typegen + tsc (route types such as PageProps<"/x"> need typegen first)
npm test           # Vitest: money, dates, files, demo repository, matrix, payments, audit text, share target

supabase start     # Postgres 17 + Auth + Storage + Realtime + Studio (needs Docker Desktop)
supabase stop
supabase db reset  # re-apply migrations + seed from scratch
supabase migration new <name>
supabase test db   # pgTAP tests in supabase/tests/ (needs the stack running)
supabase gen types typescript --local > src/lib/supabase/database.types.ts   # regenerate after schema changes
node scripts/create-first-admin.mjs   # create the first admin (see script header for env vars)
node scripts/build-cloud-sql.mjs      # bundle migrations into supabase/cloud-setup.sql (see docs/supabase-cloud-setup.md)
```

`npm run dev` needs no Supabase: it runs on the in-memory `demo` data driver (see Data layer). `supabase start` is only for database work. Studio: http://127.0.0.1:54323 · API: http://127.0.0.1:54321 · Inbucket: http://127.0.0.1:54324 (unused — the app sends no email).

**Database tests are pgTAP**: `supabase test db` runs `supabase/tests/*.sql`. Run `supabase db reset` first so the tests see the current migrations. Vitest covers small TS logic in `src/**/__tests__` and `*.test.ts`; there are no UI tests.

Seed files: `supabase/seed.sql` is local-dev only (categories, recipient row, four users with the public password `password123`); `supabase/production-seed.sql` holds only the categories and recipient row and is run once on a new project.

## Next.js 16 — read the docs first

`AGENTS.md` (auto-generated and re-added by `next dev`) is binding: this Next.js version has breaking changes versus training data. Read the relevant guide under `node_modules/next/dist/docs/` before writing routing, caching, or data-fetching code. Do not strip the `nextjs-agent-rules` block from `AGENTS.md` — it regenerates; commit it with your work.

Specifics already in play here:

- `cookies()` is async — `await` it (see `src/lib/supabase/server.ts`).
- Layout/page props come from the generated global types: `LayoutProps<"/">`, not a hand-written `{ children }` interface.
- `cacheComponents: true` and `partialPrefetching: true` are on in `next.config.ts`. Anything dynamic needs explicit opt-out/`Suspense` handling; don't assume request-time rendering by default.
- Tailwind v4 runs through a Turbopack loader rule (`@tailwindcss/turbopack`) configured in `next.config.ts`, not PostCSS. Theme tokens live in `@theme inline` in `src/app/globals.css` — there is no `tailwind.config.*`.
- `turbopack.root` is pinned to `__dirname` on purpose: a stray `package-lock.json` in `C:\Users\aizam` otherwise hijacks root inference. Leave it.

## Supabase clients

Two factories, both named `createClient`, both anon-key only — pick by execution context:

- `src/lib/supabase/client.ts` — `"use client"`, browser/Client Components.
- `src/lib/supabase/server.ts` — Server Components & Route Handlers, async, wires Next cookies for session persistence. Its `setAll` swallows errors because Server Components cannot write cookies.

`SUPABASE_SERVICE_ROLE_KEY` is server-only and must never get a `NEXT_PUBLIC_` prefix or reach a client bundle. Access control is Row Level Security — assume anon key is public and write policies accordingly.

Env: copy `.env.example` → `.env.local`; local dev points at `http://127.0.0.1:54321`.

## Data layer

Screens and Server Actions never touch Supabase or the demo store directly:

- `src/lib/data/repository.ts` is the one interface; `getRepository()` in `src/lib/data/index.ts` picks the driver from `SETARA_DATA_DRIVER`.
- `src/lib/data/demo/` is an in-memory house that follows the same rules and `SETARA_*` error codes as the RPCs. `next dev` defaults to it, and a restart resets it. A production server throws unless the variable is set.
- The `supabase` driver does not exist yet. When it does, it implements the same interface and no screen should need to change.
- `getRepository()` awaits `cookies()` and `io()`, so call it under `<Suspense>`; code after it may read the clock.
- Writes go through `src/app/actions/*` (zod + `runAction`) and the client hook `useSubmit`; they call `refresh()` when done.
- Next.js keeps visited pages mounted but hidden. Use `useSheet` for drawers and dialogs so they close on navigation.

## Domain invariants

- **Money is integer sen**, never float. RM200.00 is `20000`. Format only at the display edge.
- **Shares round UP to the nearest 10 sen**: `ceil(total / (n*10)) * 10`; the surplus is shown, not redistributed (PRD §8).
- **Receipts** go in a *private* Storage bucket, served via signed URLs — never a public bucket. Only the owner and admins can read them; original bill statements are readable by all occupants.
- **"Lewat" (overdue) is derived at read time** from the deadline (23:59 Asia/Kuala_Lumpur), never stored.
- **Records are never deleted or silently overwritten**; admin corrections require a reason and go to the append-only audit log.
- **Schema lives in `supabase/migrations/`**; clients are SELECT-only, writes go through RPCs in `public`, helpers in `private`; error codes `SETARA_*`. Default privileges for `postgres` are revoked, so every new function or table needs an explicit `grant` or clients get `42501`. Generated types: `src/lib/supabase/database.types.ts` (regenerate, never hand-edit).

## Current state

Phase 1 (database) is done: schema, RLS, storage, RPCs, daily pg_cron job, pgTAP tests, seed data, generated types and typed Supabase clients.

The app is done on the demo driver: every resident and admin screen, forms, theme, PWA (offline page, Android share target), Dockerfile and CI workflow. `src/app/prototaip/` is the original clickable mock, kept for reference.

Still to do, in this order: the `supabase` data driver, two database gaps (missed months cannot be billed; the overdue notice is sent once per bill even if the deadline is extended), Realtime instead of the 30 s `LiveRefresh`, then go-live on Dokploy. Default branch for PRs is `main`.
