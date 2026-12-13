# Rental Passport Rwanda

**A Verified Rental History and Property Performance Assessment System**
Final-year project prototype (Financial Technology), in collaboration with CONTEXT LTD, Kigali.

> All people, properties and payments in this prototype are **simulated**. Do not load real tenant or payment data.

One repository, two applications:

| Folder | What it is | Port |
|---|---|---|
| `frontend/` | Next.js (React) web interface | 3000 |
| `backend/` | Node.js + Express REST API | 4000 |
| PostgreSQL | Database | 5432 |

The interface is a responsive dashboard app with a separate workspace for each role: tenants (rental passport, sharing and privacy), owners and managers (properties, tenancies, performance reports, lender preview), lenders (authorized summaries), reviewers (evidence queue, dispute decisions) and a full **admin portal** (users and identity checks, one-time passwords, consents, filterable and exportable audit log, ledger integrity). Passports, lender summaries and performance reports can be downloaded as PDF.

**Public website** (no sign-in): home page, **Homes to rent** (vacant units that landlords choose to list, with filters), **Rental market** (anonymous totals by district and size; groups smaller than 3 homes are hidden), How it works, About, Questions, Privacy, Terms and a Contact form whose messages land in the admin inbox. Tenants can show interest in a home and share their passport with that landlord for 14 days in one step.

The design uses warm paper tones, ink-black actions, terracotta and ochre accents and a decorative band taken from **imigongo**, the geometric relief art of eastern Rwanda, with Fraunces for headings.

The browser only talks to Next.js. Next.js forwards every `/api/*` request to the backend, so the session cookie stays first-party and no CORS is needed.

## Modules

| # | Module | Where |
|---|---|---|
| 1 | User and identity registration (roles, admin identity confirmation, encrypted national ID) | `backend/src/routes/auth.js`, `admin.js` |
| 2 | Property and unit registry (owners, managers, portfolios) | `routes/properties.js` |
| 3 | Tenancy records (tenant ⇄ unit, dates, agreed rent) | `routes/tenancies.js` |
| 4 | Rent payment recording (monthly charges, instalments, arrangements) | `routes/tenancies.js` |
| 5 | Record verification (two-party confirmation, evidence review) | `routes/tenancies.js`, `routes/evidence.js` |
| 6 | Consent and authorized access (time-limited, revocable, logged) | `routes/consents.js` |
| 7 | Dispute and correction (corrections as new versions) | `routes/disputes.js` |
| 8 | Property performance dashboard (occupancy, charged vs received, on time) | `routes/reports.js`, `lib/performance.js` |
| 9 | Authorized lender summary (aggregate only, no tenant data) | `routes/consents.js` |
| 10 | Security and audit (hash-chained ledger, append-only audit log, RBAC) | `lib/ledger.js`, `lib/audit.js`, `lib/access.js` |

## Technical challenges demonstrated

- **Two-party verification.** A tenancy or payment entered by one side becomes verified only when the *other* side confirms it, or a reviewer accepts uploaded evidence. The creator cannot confirm their own record. Each record shows its level: self-reported, confirmed, evidence reviewed, or disputed.
- **Consent-based, time-limited sharing.** A tenant grants a named landlord or lender access for 1–90 days, can withdraw it at any time, and sees every view under "Who looked". Owners grant lenders access to an aggregate portfolio summary in the same way.
- **Tamper-evident history.** Every version of every record is appended to `record_versions`, each entry holding the SHA-256 hash of the previous one. Database triggers block `UPDATE`/`DELETE` on the ledger and audit log, and **Integrity** re-verifies the chain.
- **Fair payment performance.** Each month's rent is a charge. It is on time if instalments reach the full amount by the due date plus grace days (or an agreed arrangement date); otherwise late, partial or unpaid. Months not yet past their deadline are not counted, and disputed months are excluded. The system shows facts, never a single opaque score.
- **Security.** bcrypt passwords, AES-256-GCM encryption of national IDs, session regeneration on login, CSRF tokens, login rate limiting, Helmet headers, object-level access checks on every record, upload type checks by file content, parameterized SQL.

## Getting started

Requirements: **Node.js 20+** and **PostgreSQL 14+**.

1. Create the database (in `psql` as a superuser):

   ```sql
   CREATE USER rp WITH PASSWORD 'rp' CREATEDB;
   CREATE DATABASE rental_passport OWNER rp;
   CREATE DATABASE rental_passport_test OWNER rp;
   ```

   Using different credentials? Copy `.env.example` to `backend/.env` and set `DATABASE_URL`.

2. Install, create the tables and load the simulated data:

   ```bash
   npm install
   ```

   ```bash
   npm run seed
   ```

3. Start both apps:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

### Demo accounts

Every account uses the password `Passw0rd!`.

| Email | Role | Try |
|---|---|---|
| `alice@demo.rw` | Tenant | Strong history across two landlords; shares it with owner2 |
| `eric@demo.rw` | Tenant | Mixed history with an open dispute |
| `samuel@demo.rw` | Tenant | A tenancy waiting for his confirmation |
| `owner@demo.rw` | Owner | Two properties, reports, lender preview |
| `owner2@demo.rw` | Owner | Views Alice's shared passport |
| `manager@demo.rw` | Manager | Manages Kicukiro Gardens |
| `lender@demo.rw` | Microfinance officer | Views owner's authorized summary |
| `reviewer@demo.rw` | Reviewer | Reviews evidence, decides disputes |
| `admin@demo.rw` | Administrator | Confirms identities, audit log, integrity |
| `newuser@demo.rw` | Tenant (pending) | Cannot act until confirmed |

## Tests

The backend tests run against `rental_passport_test` (override with `TEST_DATABASE_URL`):

```bash
npm test
```

They cover public listings (no personal data, only vacant units, owner-only listing), interest with passport sharing, market-statistics suppression, the contact inbox, payment classification (grace, instalments, arrangements, disputes), access control between users, two-party confirmation, consent grant/withdraw/expiry with logging, lender data minimization, dispute correction as a new version, ledger tamper detection, evidence file validation, and encryption of national IDs.

## Deploying to Netlify (website, API and database on one site)

`netlify.toml` builds the Next.js app from `frontend/` and runs the Express API as a
Netlify Function (`backend/netlify/functions/api.mjs`) at `/api/*` on the same site, so
sign-in cookies stay first-party and nothing else needs hosting.

1. **Connect the repository** in Netlify (Add new project → Import from Git). The build
   settings come from `netlify.toml`; leave them as they are.
2. **Add a database**, either:
   - **Netlify DB**: in the Netlify dashboard, add the Neon extension / Netlify DB to the
     site (or run `npx netlify db init` in the repository). It sets `NETLIFY_DATABASE_URL`
     for you, and the backend uses it automatically; or
   - your own **Neon or Supabase** database: set `DATABASE_URL` to its connection string.
3. **Set the secrets** (Site configuration → Environment variables), each 64 hex characters,
   generated with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`:
   - `SESSION_SECRET`
   - `DATA_KEY` (encrypts national IDs; keep it safe, and never change it once there is data)
4. **Deploy** (Deploys → Trigger deploy). Each build creates or updates the tables, and loads
   the simulated demo accounts (password `Passw0rd!`) only when the database has no users yet;
   set `SEED_DEMO=false` to skip the demo data. An existing database is never wiped.

If the API answers "The Rental Passport API is not configured yet", the message names the
missing variable: add it and deploy again.

## Deploying to Vercel with Neon or Supabase

The repository deploys as **two Vercel projects** from the same Git repository, plus one Postgres database on **Neon** or **Supabase** (both work; pick one).

```
Browser ──► frontend (Next.js, Vercel)  ──/api/*──►  backend (Express as a Vercel function)  ──►  Neon or Supabase Postgres
```

The browser only ever talks to the frontend domain, so the session cookie is first-party.

### 1. Create the database

**Option A: Neon**

1. Create a project at [neon.tech](https://neon.tech) (pick the region closest to your Vercel region).
2. Copy the **pooled** connection string (the host contains `-pooler`). It ends in `?sslmode=require`.

**Option B: Supabase**

1. Create a project at [supabase.com](https://supabase.com).
2. Click **Connect** and copy the **Transaction pooler** connection string (host `…pooler.supabase.com`, port `6543`). Use the pooler, not the direct connection: Vercel functions cannot reach Supabase's IPv6-only direct host.
3. Replace `[YOUR-PASSWORD]` with your database password.
4. Optional, recommended: to verify Supabase's TLS certificate, download the CA certificate (Project Settings → Database → SSL configuration) and set its contents as `DATABASE_SSL_CA`. Without it the connection is still encrypted, but the server certificate is not verified.

Only the database tables are used: Supabase Auth and Storage are not needed (the app has its own login, and evidence files are stored in Postgres).

### 2. Create the tables (and the demo data) from your machine

Generate two secrets once and keep them; you will paste the same values into Vercel:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put them in `backend/.env` together with the connection string:

```
DATABASE_URL=<your Neon or Supabase pooled connection string>
DATA_KEY=<first value>
SESSION_SECRET=<second value>
```

Then:

```bash
npm run migrate
```

```bash
npm run seed
```

`seed` loads the simulated demo accounts and **erases existing data**: skip it for a real deployment and create the first administrator with the seed's `admin@demo.rw`, or change its password immediately after signing in.

### 3. Deploy the backend

New Vercel project → import this repository → **Root Directory: `backend`** (framework preset: *Other*). Environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | the pooled connection string (Neon or Supabase) |
| `DATABASE_SSL_CA` | Supabase only, optional: the CA certificate contents |
| `DATA_KEY` | the same 64-hex value used when seeding |
| `SESSION_SECRET` | the same 64-hex value |
| `NODE_ENV` | `production` |

`backend/vercel.json` routes every request to `api/index.js` (the Express app). Check it with `https://<backend>.vercel.app/api/auth/me`, which should return JSON.

### 4. Deploy the frontend

New Vercel project → same repository → **Root Directory: `frontend`** (framework preset: *Next.js*). Environment variable:

| Name | Value |
|---|---|
| `BACKEND_URL` | the backend's URL, e.g. `https://rental-passport-api.vercel.app` (no trailing slash) |

`BACKEND_URL` is read when the frontend is built: redeploy the frontend if you change it.

Open the frontend URL and sign in with a demo account.

### Notes

- Evidence files are stored in Postgres (`BYTEA`, max 4 MB each), so nothing is written to the function's disk.
- Sessions live in the `session` table; login throttling is also database-backed, so it works across function instances.
- The function uses a small connection pool (3), which suits Neon's and Supabase's pooled endpoints.
- TLS is set up automatically: verified for Neon, encrypted for Supabase (verified when `DATABASE_SSL_CA` is set). Set `DATABASE_SSL=off` only for a database without TLS.

## Running in production elsewhere

```bash
npm run build
```

```bash
npm start
```

Serve over HTTPS behind a reverse proxy, set `NODE_ENV=production`, `DATA_KEY` and `SESSION_SECRET` for the backend, and `BACKEND_URL` for the frontend if the API is not on `localhost:4000`.

## API overview

All endpoints are under `/api`, return JSON, and require the `X-CSRF-Token` header (from `GET /api/auth/me`) on any non-GET request.

| Area | Endpoints |
|---|---|
| Auth | `GET /auth/me`, `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/password`, `POST /auth/profile` |
| Properties | `GET/POST /properties`, `GET /properties/:id`, `POST /properties/:id/units`, `POST /properties/:id/managers`, `DELETE /properties/:id/managers/:mid` |
| Tenancies | `GET /tenancies`, `POST /properties/:id/tenancies`, `GET /units`, `POST /tenancies/claim`, `GET /tenancies/:id`, `POST /tenancies/:id/confirm`, `POST /tenancies/:id/end` |
| Payments | `POST /tenancies/:id/payments`, `POST /payments/:id/confirm`, `POST /charges/:id/arrangement` |
| Evidence | `POST /uploads/:type/:id` (multipart), `GET /evidence/:id/file`, `GET /review`, `POST /evidence/:id/review` |
| Disputes | `POST /records/:type/:id/disputes`, `GET /disputes`, `GET /disputes/:id`, `POST /disputes/:id/resolve` |
| Consent | `GET/POST /consents`, `POST /consents/:id/revoke`, `GET /history`, `GET /shared`, `GET /shared/history/:tenantId`, `GET /shared/portfolio/:ownerId` |
| Reports | `GET /reports`, `GET /reports/property/:id`, `GET /reports/lender-preview`, `GET /dashboard` |
| Public | `GET /public/listings`, `GET /public/listings/:id`, `POST /public/listings/:id/interest` (tenant), `POST /units/:id/listing` (owner/manager), `GET /public/stats`, `POST /public/contact` |
| Admin | `GET /admin/stats`, `GET/POST /admin/users`, `POST /admin/users/:id/identity`, `/role`, `/active`, `/reset-password`, `GET /admin/consents`, `GET /admin/messages`, `POST /admin/messages/:id/handled`, `GET /admin/audit`, `GET /admin/integrity` |

## Scope and open questions

Built from the project letter analysis. Points still to confirm with CONTEXT LTD: whether the owner-monitoring and lender-summary passages (struck through in the photographed letter) are in scope; who reviews disputes and within what time; what evidence counts as verification; and whether sharing with lenders falls under National Bank of Rwanda credit-information rules. A live system would also need compliance with Rwanda's personal data protection law (Law No. 058/2021).
