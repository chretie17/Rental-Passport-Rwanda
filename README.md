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
- **Consent-based, time-limited sharing.** A tenant grants a named landlord or lender access for 1–90 days, can withdraw it at any time, and sees every view in "Activity on my data". Owners grant lenders access to an aggregate portfolio summary in the same way.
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

They cover payment classification (grace, instalments, arrangements, disputes), access control between users, two-party confirmation, consent grant/withdraw/expiry with logging, lender data minimization, dispute correction as a new version, ledger tamper detection, evidence file validation, and encryption of national IDs.

## Production build

```bash
npm run build
```

```bash
npm start
```

Serve over HTTPS behind a reverse proxy and set `NODE_ENV=production` for the backend so cookies are marked Secure. Set `BACKEND_URL` for the frontend if the API is not on `localhost:4000`.

## API overview

All endpoints are under `/api`, return JSON, and require the `X-CSRF-Token` header (from `GET /api/auth/me`) on any non-GET request.

| Area | Endpoints |
|---|---|
| Auth | `GET /auth/me`, `POST /auth/login`, `POST /auth/register`, `POST /auth/logout` |
| Properties | `GET/POST /properties`, `GET /properties/:id`, `POST /properties/:id/units`, `POST /properties/:id/managers`, `DELETE /properties/:id/managers/:mid` |
| Tenancies | `GET /tenancies`, `POST /properties/:id/tenancies`, `GET /units`, `POST /tenancies/claim`, `GET /tenancies/:id`, `POST /tenancies/:id/confirm`, `POST /tenancies/:id/end` |
| Payments | `POST /tenancies/:id/payments`, `POST /payments/:id/confirm`, `POST /charges/:id/arrangement` |
| Evidence | `POST /uploads/:type/:id` (multipart), `GET /evidence/:id/file`, `GET /review`, `POST /evidence/:id/review` |
| Disputes | `POST /records/:type/:id/disputes`, `GET /disputes`, `GET /disputes/:id`, `POST /disputes/:id/resolve` |
| Consent | `GET/POST /consents`, `POST /consents/:id/revoke`, `GET /history`, `GET /shared`, `GET /shared/history/:tenantId`, `GET /shared/portfolio/:ownerId` |
| Reports | `GET /reports`, `GET /reports/property/:id`, `GET /reports/lender-preview`, `GET /dashboard` |
| Admin | `GET /admin/users`, `POST /admin/users/:id/identity`, `POST /admin/users/:id/role`, `POST /admin/users/:id/active`, `GET /admin/audit`, `GET /admin/integrity` |

## Scope and open questions

Built from the project letter analysis. Points still to confirm with CONTEXT LTD: whether the owner-monitoring and lender-summary passages (struck through in the photographed letter) are in scope; who reviews disputes and within what time; what evidence counts as verification; and whether sharing with lenders falls under National Bank of Rwanda credit-information rules. A live system would also need compliance with Rwanda's personal data protection law (Law No. 058/2021).
