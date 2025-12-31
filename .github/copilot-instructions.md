# Copilot instructions (starasiatech)

## Big picture

- Monorepo with:
  - `starasia-api/`: Express + TypeORM + PostgreSQL API.
  - `starasia-web/`: Next.js App Router frontend.
- Core domain is book rental: **User**, **Book**, **Rental** (see compiled entities in `starasia-api/dist/entities/*`).

## Backend (`starasia-api/`)

### Runtime entrypoints and current state

- TypeScript sources live in `starasia-api/src/` and are the source-of-truth.
- Build output is emitted to `starasia-api/dist/`.
- Main server entry is `src/index.ts` (compiled to `dist/index.js`).
- API mounts routes: `/auth`, `/users`, `/books`, `/rentals`.

### Environment variables (required)

Create `starasia-api/.env` with:

- `PORT=3000`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USERNAME=starasia_user`
- `DB_PASSWORD=starasia_pass`
- `DB_NAME=starasia_db`
- `JWT_SECRET=...` (required for login + middleware)

### Run & seed

- Dev API (TS): `npm -w starasia-api run dev`
- Build API: `npm -w starasia-api run build`
- Start API (compiled JS): `npm -w starasia-api run start`
- DB migrate: `npm -w starasia-api run db:migrate`
- DB seed: `npm -w starasia-api run db:seed`
- DB setup: `npm -w starasia-api run db:setup`

### Auth & authorization conventions

- JWT is expected as `Authorization: Bearer <token>`.
- Auth middleware lives in `src/middlewares/authMiddleware.ts`.
  - `authenticateToken` populates `req.user` with `{ userId, role }`.
  - `authorizeRole([UserRole.ADMIN])` guards admin endpoints.

### Service/controller pattern

- Routes instantiate a controller per resource (see `dist/routes/*Routes.js`).
- Controllers are thin: parse request → call service → return JSON (see `dist/controllers/*Controller.js`).
- Services own DB logic via repositories from `AppDataSource` (see `dist/services/*Service.js`).
- Use transactions for state changes that touch multiple tables (example: `RentalService.borrowBook()` and `returnBook()` use `AppDataSource.transaction`).

### Data model and APIs (current)

- `/auth/register` and `/auth/login` (see `dist/controllers/AuthController.js`).

- Auth:
  - `POST /auth/register`
  - `POST /auth/login`

- Users (admin-only):
  - `GET /users`
  - `POST /users`
  - `POST /users/:id/reset-password` (body `{ password }`)

- Books:
  - Public catalog (landing page): `GET /books`, `GET /books/:id`
  - Admin-only content fetch: `GET /books/:id/content`
  - Admin-only mutate: `POST /books`, `PUT /books/:id`, `DELETE /books/:id`

- Rentals:
  - Create request (auth): `POST /rentals/request` (alias: `POST /rentals/borrow`) body `{ bookId, durationMinutes }`
  - My rentals (auth): `GET /rentals/my`
  - My requests (auth): `GET /rentals/my/requests`
  - Admin list (admin-only): `GET /rentals`
  - Admin approve/reject: `POST /rentals/approve/:id`, `POST /rentals/reject/:id`
  - Return (auth): `POST /rentals/return/:id`
  - Rental-scoped book content (auth): `GET /rentals/:id/content` (only valid during rental duration)

- Rental status enum includes: `REQUESTED`, `BORROWED`, `REJECTED`, `RETURNED`, `OVERDUE`.

### TypeORM notes (important)

- `src/config/data-source.ts` uses `synchronize: false` and runs schema changes via migrations.
- Migrations are loaded from `src/migrations/*.{ts,js}`.
- Migrations are executed with `--transaction each` to avoid issues with Postgres enum alterations.

## Frontend (`starasia-web/`)

### Next.js structure

- Uses Next App Router under `src/app/` (see `src/app/layout.tsx` and `src/app/page.tsx`).
- Auth state is managed client-side via `src/context/AuthContext.tsx` (localStorage token + user).
  - Redirects by role: ADMIN → `/admin/dashboard`, USER → `/dashboard`.

### Home behavior

- Home (`/`) menampilkan katalog buku (public) dan modal "Pinjam".
- Jika sudah login, Home menampilkan tombol navigasi ke dashboard sesuai role.
- Jika belum login, modal "Pinjam" menampilkan CTA login/register.

### API client expectation

- Pages import `api` from `@/lib/api` (e.g. `src/app/login/page.tsx`, `src/app/register/page.tsx`), but `src/lib/` is currently empty.
  - When implementing, prefer a single Axios instance that:
    - sets `baseURL` via `NEXT_PUBLIC_API_URL`
    - attaches `Authorization` header from localStorage token

## Repo-specific “gotchas” to keep in mind

- Backend dependencies used in `dist/` (e.g. `bcryptjs`, `jsonwebtoken`) must exist in `starasia-api/package.json` for fresh installs.
- Prefer updating/adding the missing TS sources in `starasia-api/src/` rather than editing compiled `dist/` directly (unless you intentionally treat `dist/` as source-of-truth).

## Model note

- If asked what model is used: GPT-5.2.
