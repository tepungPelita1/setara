# Setara

Aplikasi pengurusan bil sewa & utiliti rumah kongsi (8 penghuni).

## Tech Stack

| Layer      | Teknologi                                                        |
| ---------- | ---------------------------------------------------------------- |
| Frontend   | Next.js 16 (App Router, TypeScript, Tailwind CSS v4, shadcn/ui)  |
| PWA        | Serwist (halaman luar talian, kongsi resit dari Android)         |
| Backend    | Supabase Cloud (Postgres + Auth + Storage + Realtime + pg_cron)  |
| Auth       | Username + password (tiada email), akaun dicipta oleh admin      |
| Deployment | Next.js di Dokploy + Cloudflare Tunnel (belum setup)             |

Keperluan penuh: [`docs/PRD.md`](docs/PRD.md).

> **Status:** semua skrin dan logik aplikasi dah siap, tetapi masih berjalan atas **data contoh dalam memori**.
> Sambungan ke Supabase belum dibuat, jadi jangan guna untuk duit sebenar lagi.

## Prasyarat

- Node.js 22+
- Docker Desktop dan Supabase CLI (`npm install -g supabase`), hanya untuk kerja database

## Setup lokal

```bash
npm install
npm run dev
```

App: http://localhost:3000. Data contoh diset semula setiap kali server dimulakan semula.
Password semua akaun contoh ialah `password123`:

| Username | Untuk cuba |
| --- | --- |
| `ali`, `siti`, `meiling` | Penghuni yang dah bayar |
| `abu`, `farah` | Penghuni yang ada bil tertunggak |
| `amin` | Admin dan ketua rumah (penerima bayaran) |
| `hakim` | Admin |
| `raj` | Log masuk pertama: wajib tukar password |

### Semakan

```bash
npm test            # ujian logik (Vitest)
npm run lint
npm run typecheck
npm run build
```

### Database

Aplikasi belum membaca database ini. Untuk kerja pada schema:

```bash
supabase start      # Postgres, Auth, Storage, Realtime, Studio
supabase db reset   # pasang semula migrations + seed
supabase test db    # ujian pgTAP
```

- Supabase Studio: http://127.0.0.1:54323
- Email tester (Inbucket, tak digunakan): http://127.0.0.1:54324

## Environment variables

`npm run dev` berjalan tanpa `.env.local`. Untuk menetapkan nilai sendiri, salin `.env.example` ke `.env.local`.

| Variable                          | Keterangan                                  |
| --------------------------------- | ------------------------------------------- |
| `SETARA_DATA_DRIVER`              | `demo` (data contoh) atau `supabase` (belum siap). Wajib diset di production. |
| `NEXT_PUBLIC_SUPABASE_URL`        | URL project Supabase (public)               |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Anon key (public, RLS protect)              |
| `SUPABASE_SERVICE_ROLE_KEY`       | Service role key — server only, JANGAN expose |

## Struktur

```
src/
  app/
    (app)/        # Skrin selepas log masuk: Utama, Rumah, Bayar, Sejarah, Notifikasi, Profil, Urus
    (auth)/       # Log masuk, tetapkan password
    (share)/      # Terima resit yang dikongsi dari app lain (Android)
    actions/      # Server Actions (semua tulisan data)
    sw.ts         # Service worker
    prototaip/    # Prototaip asal untuk rujukan
  components/     # setara/ (dikongsi), ui/ (shadcn), selebihnya ikut skrin
  lib/
    data/         # Repository: satu antara muka, pemacu `demo/` dan (nanti) Supabase
    supabase/     # Supabase clients (browser & server)
supabase/
  config.toml     # Supabase local config
  migrations/     # SQL migrations (schema, RLS, RPC, job harian)
  tests/          # Ujian pgTAP (`supabase test db`)
  seed.sql        # Data seed LOCAL sahaja (4 pengguna, kata laluan awam)
  production-seed.sql  # Kategori bil + penerima bayaran; jalankan sekali di projek baru
scripts/
  create-first-admin.mjs  # Cipta admin pertama (env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_*)
docs/
  PRD.md          # Keperluan produk (v1.1)
```

## Docker

```bash
docker build --build-arg NEXT_PUBLIC_SUPABASE_URL=... --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=... -t setara .
docker run -p 3000:3000 -e SETARA_DATA_DRIVER=demo setara
```

Kuki log masuk hanya dihantar melalui HTTPS atau `localhost`.

## Perhatian

- **Money** disimpan sebagai integer sen (RM200.00 = `20000`), bukan float.
- **Receipt** disimpan dalam Storage bucket private (signed URL), bukan public.
- Bahagian setiap orang dibundarkan **ke atas ke 10 sen terdekat**; lebihan dipaparkan.
- Schema database ada dalam `supabase/migrations/`; klien hanya boleh SELECT, tulis melalui RPC.
