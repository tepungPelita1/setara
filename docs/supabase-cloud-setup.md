# Pasang Database Setara di Supabase Cloud

Panduan sekali jalan untuk projek Supabase baharu. Ikut **susunan langkah** ni. Kalau seed kategori dijalankan terlalu awal, job harian akan cipta bil Sewa dan WiFi dengan amaun contoh, dan bil tu dibahagi kepada sesiapa yang ada masa tu sahaja.

## Fail yang terlibat

| Fail | Paste ke SQL Editor? |
|---|---|
| `supabase/cloud-setup.sql` | **Ya**, langkah 3. Jana dengan `node scripts/build-cloud-sql.mjs`. |
| `supabase/production-seed.sql` | **Ya**, langkah 6 sahaja, selepas edit amaun. |
| `supabase/seed.sql` | **JANGAN.** Ada pengguna dengan password awam `password123`. |
| `supabase/tests/*` | **JANGAN.** Untuk ujian local sahaja. |

## Langkah

### 1. Cipta projek
- Region: **Southeast Asia (Singapore)**. Plan: Free.
- Simpan password database di tempat selamat.

### 2. Tetapan Auth (Dashboard → Authentication → Sign In / Providers)
- **Matikan** "Allow new users to sign up".
- **Biarkan Email provider hidup.** Login guna username ditukar jadi `<username>@setara.internal` di belakang, jadi kalau provider Email dimatikan, login password pun mati.
- "Confirm email" boleh dibiarkan; akaun dicipta oleh admin dengan e-mel yang dah disahkan.

### 3. Pasang schema
1. Dashboard → Database → Extensions → hidupkan **pg_cron** dulu. Ini elak ralat `permission denied for schema cron`.
2. Di komputer: `node scripts/build-cloud-sql.mjs`. Ia hasilkan `supabase/cloud-setup.sql`.
3. SQL Editor → New query → paste **seluruh** isi `supabase/cloud-setup.sql` → Run.
   - Fail ni satu transaksi. Kalau ada ralat, tiada apa yang tersimpan; betulkan dan run semula.
   - Kalau berjaya tapi di-run kali kedua, ia akan gagal pada `create schema private`. Itu normal, maksudnya schema dah ada.

### 4. Cipta admin pertama
Ambil URL projek dan **service_role key** dari Dashboard → Project Settings → API. Kemudian di komputer (PowerShell):

```powershell
$env:SUPABASE_URL="https://<projek>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="<service_role key>"
$env:ADMIN_USERNAME="<username>"
$env:ADMIN_FULL_NAME="<nama penuh>"
$env:ADMIN_TEMP_PASSWORD="<password sementara>"
node scripts/create-first-admin.mjs
```

- Kalau keluar ralat e-mel tidak sah (`@setara.internal` ditolak), **berhenti di sini** dan beritahu. Konvensyen username perlu ditukar sebelum teruskan.
- Kalau gagal separuh jalan, padam pengguna yang tergantung di Dashboard → Authentication → Users, kemudian cuba lagi.
- Jangan simpan service_role key dalam fail yang di-commit.

### 5. Tambah semua penghuni
Penghuni ditambah melalui aplikasi (halaman admin, Fasa 2). **Tunggu sampai semua 8 penghuni aktif** sebelum langkah 6, supaya bil pertama dibahagi betul.

### 6. Seed kategori bil
1. Buka `supabase/production-seed.sql` dan tukar amaun sebenar (dalam **sen**: RM1,200.00 = `120000`):
   - `sewa`: amaun sewa, tarikh bil hari 1, tarikh akhir hari 7
   - `wifi`: amaun WiFi, hari 1, tarikh akhir hari 15
   - `air` dan `elektrik`: amaun berubah, admin isi setiap bulan
2. SQL Editor → paste → Run. Selamat di-run dua kali.

Selepas ni, job harian (00:05 waktu Malaysia) akan cipta bil bulan semasa secara automatik.

### 7. Semak
Run dalam SQL Editor:

```sql
-- job harian wujud
select jobname, schedule from cron.job;
-- 4 kategori
select code, default_amount_sen from public.bill_categories order by sort_order;
-- boleh tamatkan sesi pengguna (untuk nyahaktif & reset password)
select has_table_privilege('postgres', 'auth.sessions', 'DELETE');
```

Esoknya, semak job berjalan tanpa ralat:

```sql
select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
```

Bila aplikasi dah siap, cuba muat naik satu fail ke setiap bucket (resit, penyata bil, QR) untuk sahkan had saiz dan jenis fail.

## Migration baharu selepas ni
Paste di SQL Editor **tidak** merekod sejarah migration. Untuk perubahan schema kemudian, pilih satu:
- Paste fail migration baharu sahaja (satu-satu, ikut susunan), atau
- Guna CLI: `supabase link`, kemudian `supabase migration repair --status applied <versi>` untuk setiap fail yang dah di-paste, barulah `supabase db push`.

## Perkara yang perlu tahu
- **Projek free plan dijeda selepas 7 hari tanpa aktiviti.** Bila dijeda, job harian tak jalan dan bil bulan tu mungkin tak dicipta.
- **Bil yang dah dibayar tak boleh ditukar amaunnya.** Admin perlu muat naik penyata bil (PDF/gambar) sebelum penghuni bayar, supaya penghuni boleh semak amaun dulu.
