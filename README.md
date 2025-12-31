# starasiatech - Aplikasi Penyewaan Buku

Monorepo:

- `starasia-api/` Express + TypeORM + PostgreSQL
- `starasia-web/` Next.js (App Router) + Tailwind + shadcn-style UI

Fitur utama:

- Auth JWT + role: `ADMIN` dan `USER`
- Alur sewa: user request/borrow → admin approve/reject → return
- Durasi sewa fleksibel (hourly/daily/weekly) tersimpan di DB
- Konten buku (`Book.content`) terproteksi: hanya dapat diakses selama durasi sewa masih valid
- Admin: CRUD buku, create user, reset password user

## Prasyarat

- Node.js 18+ (disarankan 20+)
- PostgreSQL sudah running (sesuai kredensial di env)

Opsional (jika ingin cepat pakai Docker untuk Postgres):

- Jalankan Postgres: `docker run --name starasia-postgres -e POSTGRES_USER=starasia_user -e POSTGRES_PASSWORD=starasia_pass -e POSTGRES_DB=starasia_db -p 5432:5432 -d postgres:16`

## Menjalankan semuanya dengan Docker (recommended)

Target: user yang `clone` repo ini bisa langsung menjalankan **Database + API + Frontend** tanpa setup manual.

### Prasyarat

- Docker Desktop (Compose v2)

### Start (1 perintah)

Dari root repo:

- Build + run semua service: `docker compose up --build`

Akses:

- Web: http://localhost:3001
- API: http://localhost:3000/health
- Postgres: `localhost:5432` (untuk tools seperti TablePlus/psql)

Catatan:

- Saat container API start, dia otomatis menjalankan migrasi.
- Seeder hanya dijalankan jika DB masih kosong (contoh: tabel `users` masih 0 row), jadi restart container tidak akan selalu re-seed.
- Seed account tersedia (lihat bagian **Akun seed**).

Penting (Docker):

- Frontend melakukan fetch daftar buku di server (Server Component). Di Docker, fetch server-side memakai URL internal `http://api:3000`.
- Untuk request dari browser tetap memakai `NEXT_PUBLIC_API_URL` (default: `http://localhost:3000`).

### Stop & reset

- Stop: `docker compose down`
- Stop + hapus data DB (reset total): `docker compose down -v`

### Konfigurasi ENV (opsional)

Secara default Compose memakai nilai berikut:

- DB user/pass/name: `starasia_user` / `starasia_pass` / `starasia_db`
- API port: `3000`
- Web port: `3001`

Kalau ingin override, buat file `.env` di root repo (file ini sudah masuk `.gitignore`). Contoh:

```dotenv
JWT_SECRET=GANTI_DENGAN_SECRET_YANG_AMAN
API_PORT=3000
WEB_PORT=3001
DB_USERNAME=starasia_user
DB_PASSWORD=starasia_pass
DB_NAME=starasia_db
NEXT_PUBLIC_API_URL=http://localhost:3000
```

Catatan: `NEXT_PUBLIC_API_URL` dipakai oleh frontend dan di-inline saat proses build image web.
Kalau mengubah nilai ini, jalankan ulang `docker compose up --build`.

### Troubleshooting cepat

- Lihat logs: `docker compose logs -f api` atau `docker compose logs -f web`
- Jalankan ulang migrate+seed: `docker compose exec api npm run db:setup`
- Kalau port bentrok, ubah `API_PORT` / `WEB_PORT` di root `.env`.

## Quick start

1. Install deps (root)

- `npm install`

2. Backend

- Copy env: `cp starasia-api/.env.example starasia-api/.env`
- Jalankan migrasi + seed: `npm -w starasia-api run db:setup`
- Start API: `npm -w starasia-api run dev`

3. Frontend

- Copy env: `cp starasia-web/.env.example starasia-web/.env`
- Start Web: `npm -w starasia-web run dev`

Alternatif: jalankan keduanya sekaligus dari root

- `npm run dev`

> Kalau pakai Docker, bagian Quick start (npm) ini bisa dilewati.

## Akun seed

- Admin: `admin@starasia.local` / `Admin123!`
- User: `user@starasia.local` / `User123!`

## Catatan penting

- Endpoint katalog buku `GET /books` bersifat public (untuk landing page). Konten buku tidak pernah ikut terbawa di endpoint public.
- Konten buku hanya bisa diakses via:
  - Admin-only: `GET /books/:id/content`
  - Rental-scoped (user/admin): `GET /rentals/:id/content` (hanya valid jika rental masih dalam durasi)
- Reset password user tersedia di halaman admin dashboard (Daftar User → Reset Password).

## Testing fitur (manual)

Di bawah ini checklist untuk verifikasi fitur utama setelah menjalankan `docker compose up --build`.

### 1) Cek service hidup

- API health: buka http://localhost:3000/health → harus `{ ok: true }`
- Web: buka http://localhost:3001 → harus muncul katalog buku

### 2) Login

- Login sebagai **User**: `user@starasia.local` / `User123!`
- Login sebagai **Admin**: `admin@starasia.local` / `Admin123!`

### 3) Alur sewa (User → Admin approve → akses konten)

1. Login sebagai User
2. Dari Home, pilih buku → klik pinjam / request rental
3. Login sebagai Admin → buka Admin Dashboard
4. Approve request rental
5. Kembali sebagai User:

- cek daftar rental / status
- akses konten buku melalui fitur content rental (hanya valid selama durasi sewa)

### 4) Return buku

1. Sebagai User, lakukan return pada rental yang aktif
2. Pastikan status berubah dan akses konten tidak lagi valid setelah return

### 5) Admin CRUD buku & user management

- Tambah / edit / hapus buku (pastikan `content` tidak pernah muncul di endpoint public)
- Buat user baru (admin-only)
- Reset password user (admin-only)

### API testing cepat (curl)

Kalau mau verifikasi tanpa UI, contoh alur via `curl` (Linux/macOS):

1. Login User → ambil token:

```bash
USER_TOKEN=$(curl -sS -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@starasia.local","password":"User123!"}' | node -p "JSON.parse(require('fs').readFileSync(0,'utf8')).token")
echo "$USER_TOKEN"
```

2. Ambil daftar buku (public):

```bash
curl -sS http://localhost:3000/books
```

3. Request rental (ganti `bookId` dengan id dari response `/books`):

```bash
curl -sS -X POST http://localhost:3000/rentals/request \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"bookId":"<BOOK_ID>","durationMinutes":60}'
```

4. Login Admin → ambil token:

```bash
ADMIN_TOKEN=$(curl -sS -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@starasia.local","password":"Admin123!"}' | node -p "JSON.parse(require('fs').readFileSync(0,'utf8')).token")
echo "$ADMIN_TOKEN"
```

5. Admin lihat daftar rental/request → ambil `id` rental:

```bash
curl -sS http://localhost:3000/rentals \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

6. Admin approve rental (ganti `<RENTAL_ID>`):

```bash
curl -sS -X POST http://localhost:3000/rentals/approve/<RENTAL_ID> \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

7. User akses konten rental (hanya valid selama durasi sewa):

```bash
curl -sS http://localhost:3000/rentals/<RENTAL_ID>/content \
  -H "Authorization: Bearer $USER_TOKEN"
```

8. User return:

```bash
curl -sS -X POST http://localhost:3000/rentals/return/<RENTAL_ID> \
  -H "Authorization: Bearer $USER_TOKEN"
```

## Publish ke GitHub (opsional)

Kalau repo ini belum jadi git repository:

```bash
git init
git add .
git commit -m "chore: initial commit"
```

Lalu buat repo kosong di GitHub, kemudian:

```bash
git remote add origin https://github.com/<org-or-user>/<repo>.git
git branch -M main
git push -u origin main
```

Pastikan tidak pernah commit file `.env` (sudah di-ignore oleh `.gitignore`).
