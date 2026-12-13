# Rental Passport Rwanda

**A Verified Rental History and Property Performance Assessment System**
Final-year project prototype (Financial Technology), in collaboration with CONTEXT LTD, Kigali.

> All people, properties and payments in this prototype are **simulated**. Do not load real tenant or payment data.

One **Next.js** app does everything: the pages (`app/`, `components/`) and the API
(`app/api/…/route.js`, with the logic in `server/`), on top of **PostgreSQL**.

| Folder | What it holds |
|---|---|
| `app/` | Pages, and `app/api/` route handlers |
| `components/`, `lib/` | Interface components and browser helpers |
| `server/` | API logic: routes, access rules, ledger, performance, sessions, `schema.sql` |
| `scripts/` | Database setup and demo data |
| `test/` | API tests |

The interface is a responsive dashboard app with a separate workspace for each role: tenants (rental passport, sharing and privacy), owners and managers (properties, tenancies, performance reports, lender preview), lenders (authorized summaries), reviewers (evidence queue, dispute decisions) and a full **admin portal** (users and identity checks, one-time passwords, consents, filterable and exportable audit log, ledger integrity). Passports, lender summaries and performance reports can be downloaded as PDF.

**Public website** (no sign-in): home page, **Homes to rent** (vacant units that landlords choose to list, with filters), **Rental market** (anonymous totals by district and size; groups smaller than 3 homes are hidden), How it works, About, Questions, Privacy, Terms and a Contact form whose messages land in the admin inbox. Tenants can show interest in a home and share their passport with that landlord for 14 days in one step.

The design uses warm paper tones, ink-black actions, terracotta and ochre accents and a decorative band taken from **imigongo**, the geometric relief art of eastern Rwanda, with Fraunces for headings.

## Modules

| # | Module | Where |
|---|---|---|
| 1 | User and identity registration (roles, admin identity confirmation, encrypted national ID) | `server/routes/auth.js`, `admin.js` |
| 2 | Property and unit registry (owners, managers, portfolios) | `routes/properties.js` |
| 3 | Tenancy records (tenant ⇄ unit, dates, agreed rent) | `routes/tenancies.js` |
| 4 | Rent payment recording (monthly charges, instalments, arrangements) | `routes/tenancies.js` |
| 5 | Record verification (two-party confirmation, evidence review) | `routes/tenancies.js`, `routes/evidence.js` |
| 6 | Consent and authorized access (time-limited, revocable, logged) | `routes/consents.js` |
| 7 | Dispute and correction (corrections as new versions) | `routes/disputes.js` |
| 8 | Property performance dashboard (occupancy, charged vs received, on time) | `routes/reports.js`, `server/lib/performance.js` |
| 9 | Authorized lender summary (aggregate only, no tenant data) | `routes/consents.js` |
| 10 | Security and audit (hash-chained ledger, append-only audit log, RBAC) | `server/lib/ledger.js`, `server/lib/audit.js`, `server/lib/access.js` |

## Technical challenges demonstrated

- **Two-party verification.** A tenancy or payment entered by one side becomes verified only when the *other* side confirms it, or a reviewer accepts uploaded evidence. The creator cannot confirm their own record. Each record shows its level: self-reported, confirmed, evidence reviewed, or disputed.
- **Consent-based, time-limited sharing.** A tenant grants a named landlord or lender access for 1–90 days, can withdraw it at any time, and sees every view under "Who looked". Owners grant lenders access to an aggregate portfolio summary in the same way.
- **Tamper-evident history.** Every version of every record is appended to `record_versions`, each entry holding the SHA-256 hash of the previous one. Database triggers block `UPDATE`/`DELETE` on the ledger and audit log, and **Integrity** re-verifies the chain.
- **Fair payment performance.** Each month's rent is a charge. It is on time if instalments reach the full amount by the due date plus grace days (or an agreed arrangement date); otherwise late, partial or unpaid. Months not yet past their deadline are not counted, and disputed months are excluded. The system shows facts, never a single opaque score.
- **Security.** bcrypt passwords, AES-256-GCM encryption of national IDs, session regeneration on login, CSRF tokens, login rate limiting, Helmet headers, object-level access checks on every record, upload type checks by file content, parameterized SQL.

## Getting started

Requirements: **Node.js 22+** and **PostgreSQL 14+** (or a free Neon / Supabase database).

1. Create a local database (in `psql` as a superuser):

   ```sql
   CREATE USER rp WITH PASSWORD 'rp' CREATEDB;
   CREATE DATABASE rental_passport OWNER rp;
   CREATE DATABASE rental_passport_test OWNER rp;
   ```

   Using another database? Copy `.env.example` to `.env.local` and set `DATABASE_URL`.

2. Install, then create the tables and the demo accounts:

   ```bash
   npm install
   ```

   ```bash
   npm run db:setup
   ```

3. Start it:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

`npm run db:reset` erases everything and reloads the demo data.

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

The API tests run against `rental_passport_test` (override with `TEST_DATABASE_URL`):

```bash
npm test
```

They cover public listings (no personal data, only vacant units, owner-only listing), interest with passport sharing, market-statistics suppression, the contact inbox, payment classification (grace, instalments, arrangements, disputes), access control between users, two-party confirmation, consent grant/withdraw/expiry with logging, lender data minimization, dispute correction as a new version, ledger tamper detection, evidence file validation, and encryption of national IDs.

## Deploying to Vercel

It is one Vercel project, and the only setting is the database.

1. Create a free database at [neon.tech](https://neon.tech) and copy its connection string
   (it starts with `postgresql://`). Or, after step 2, use **Storage → Neon** in Vercel, which sets it for you.
2. In Vercel: **Add New → Project**, import this repository and keep the defaults
   (framework *Next.js*, root directory `./`).
3. Under **Environment Variables** add `DATABASE_URL` = the connection string, with no quotes
   and no `psql` in front, then **Deploy**.
4. Open the site and sign in with `admin@demo.rw` / `Passw0rd!`.

The tables and the demo accounts are created automatically: before the build when the database
is reachable, otherwise on the first request. Demo data is loaded only into an empty database;
nothing is ever wiped. Set `SEED_DEMO=false` to start with an empty system instead.

Optional settings: `DATA_KEY` (64 hex characters) to use your own key for encrypting national
IDs; `DATABASE_SSL_CA` to verify a Supabase TLS certificate.

## Running it elsewhere

```bash
npm run build
```

```bash
npm start
```

Set `DATABASE_URL`, run `npm run db:setup` once, and serve over HTTPS.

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
