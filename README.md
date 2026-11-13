# Setara

Aplikasi pengurusan bil sewa & utiliti rumah kongsi (8 penghuni).

## Tech Stack

| Layer      | Teknologi                                                        |
| ---------- | ---------------------------------------------------------------- |
| Frontend   | Next.js 16 (App Router, TypeScript, Tailwind CSS v4)             |
| Backend    | Supabase Cloud (Postgres + Auth + Storage + Realtime + pg_cron)  |
| Auth       | Username + password (tiada email), akaun dicipta oleh admin      |
| Deployment | Next.js di Dokploy + Cloudflare Tunnel (belum setup)             |

Keperluan penuh: [`docs/PRD.md`](docs/PRD.md).

## Prasyarat

- Node.js 20.9+
- Docker Desktop (untuk Supabase local)
- Supabase CLI (`npm install -g supabase`)

## Setup lokal

```bash
# 1. Install dependencies
npm install

# 2. Start Supabase local (Postgres, Auth, Storage, Realtime, Studio)
supabase start

# 3. Start Next.js dev server
npm run dev
```

- App: http://localhost:3000
- Supabase Studio: http://127.0.0.1:54323
- Email tester (Inbucket, tak digunakan): http://127.0.0.1:54324

## Environment variables

Salin `.env.example` ke `.env.local` (untuk local dev guna `http://127.0.0.1:54321`).

| Variable                          | Keterangan                                  |
| --------------------------------- | ------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`        | URL project Supabase (public)               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Anon key (public, RLS protect)              |
| `SUPABASE_SERVICE_ROLE_KEY`       | Service role key — server only, JANGAN expose |

## Struktur

```
src/
  app/            # App Router (pages & layouts)
  components/     # React components
  lib/
    supabase/     # Supabase clients (browser & server)
supabase/
  config.toml     # Supabase local config
  migrations/     # SQL migrations (belum wujud — schema langkah seterusnya)
docs/
  PRD.md          # Keperluan produk (v1.1)
```

## Perhatian

- **Money** disimpan sebagai integer sen (RM200.00 = `20000`), bukan float.
- **Receipt** disimpan dalam Storage bucket private (signed URL), bukan public.
- Bahagian setiap orang dibundarkan **ke atas ke 10 sen terdekat**; lebihan dipaparkan.
- Database schema belum direka — langkah seterusnya selepas PRD.
