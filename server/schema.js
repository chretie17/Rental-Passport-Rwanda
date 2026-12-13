// The database schema. Safe to run again: every statement is idempotent.
module.exports = String.raw`-- Rental Passport Rwanda: PostgreSQL schema (idempotent)

CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  full_name       TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  phone           TEXT,
  national_id_enc TEXT,                       -- AES-256-GCM encrypted at rest
  role            TEXT NOT NULL CHECK (role IN ('tenant','owner','manager','lender','reviewer','admin')),
  institution     TEXT,                       -- bank / MFI name for lenders
  identity_status TEXT NOT NULL DEFAULT 'pending' CHECK (identity_status IN ('pending','confirmed','rejected')),
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash   TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS properties (
  id         SERIAL PRIMARY KEY,
  owner_id   INT NOT NULL REFERENCES users(id),
  name       TEXT NOT NULL,
  district   TEXT NOT NULL,
  sector     TEXT,
  address    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS property_managers (
  property_id INT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  manager_id  INT NOT NULL REFERENCES users(id),
  PRIMARY KEY (property_id, manager_id)
);

CREATE TABLE IF NOT EXISTS units (
  id           SERIAL PRIMARY KEY,
  property_id  INT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  bedrooms     INT NOT NULL DEFAULT 1 CHECK (bedrooms >= 0),
  monthly_rent BIGINT NOT NULL CHECK (monthly_rent > 0),  -- listed rent in RWF
  UNIQUE (property_id, label)
);

CREATE TABLE IF NOT EXISTS tenancies (
  id                SERIAL PRIMARY KEY,
  unit_id           INT NOT NULL REFERENCES units(id),
  tenant_id         INT NOT NULL REFERENCES users(id),
  start_date        DATE NOT NULL,
  end_date          DATE,
  agreed_rent       BIGINT NOT NULL CHECK (agreed_rent > 0),
  due_day           INT NOT NULL DEFAULT 5 CHECK (due_day BETWEEN 1 AND 28),
  grace_days        INT NOT NULL DEFAULT 3 CHECK (grace_days BETWEEN 0 AND 30),
  created_by        INT NOT NULL REFERENCES users(id),
  confirmed_by      INT REFERENCES users(id),
  confirmed_at      TIMESTAMPTZ,
  evidence_verified BOOLEAN NOT NULL DEFAULT FALSE,
  version           INT NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS rent_charges (
  id                   SERIAL PRIMARY KEY,
  tenancy_id           INT NOT NULL REFERENCES tenancies(id) ON DELETE CASCADE,
  period               CHAR(7) NOT NULL,            -- YYYY-MM
  amount_due           BIGINT NOT NULL CHECK (amount_due > 0),
  due_date             DATE NOT NULL,
  arrangement_due_date DATE,                        -- agreed payment arrangement
  arrangement_note     TEXT,
  UNIQUE (tenancy_id, period)
);

CREATE TABLE IF NOT EXISTS payments (
  id                SERIAL PRIMARY KEY,
  tenancy_id        INT NOT NULL REFERENCES tenancies(id),
  charge_id         INT NOT NULL REFERENCES rent_charges(id),
  amount            BIGINT NOT NULL CHECK (amount > 0),
  paid_date         DATE NOT NULL,
  method            TEXT NOT NULL CHECK (method IN ('mobile_money','bank_transfer','cash','other')),
  reference         TEXT,
  created_by        INT NOT NULL REFERENCES users(id),
  confirmed_by      INT REFERENCES users(id),
  confirmed_at      TIMESTAMPTZ,
  evidence_verified BOOLEAN NOT NULL DEFAULT FALSE,
  version           INT NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence (
  id            SERIAL PRIMARY KEY,
  entity_type   TEXT NOT NULL CHECK (entity_type IN ('tenancy','payment')),
  entity_id     INT NOT NULL,
  original_name TEXT NOT NULL,
  mime          TEXT NOT NULL,
  size_bytes    INT NOT NULL,
  content       BYTEA NOT NULL,             -- stored in Postgres: serverless hosts have no persistent disk
  description   TEXT,
  uploaded_by   INT NOT NULL REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  reviewed_by   INT REFERENCES users(id),
  reviewed_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS consents (
  id          SERIAL PRIMARY KEY,
  subject_id  INT NOT NULL REFERENCES users(id),   -- tenant (history) or owner (portfolio)
  grantee_id  INT NOT NULL REFERENCES users(id),
  scope       TEXT NOT NULL CHECK (scope IN ('tenant_history','portfolio_summary')),
  purpose     TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (subject_id <> grantee_id)
);

CREATE TABLE IF NOT EXISTS disputes (
  id          SERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('tenancy','payment')),
  entity_id   INT NOT NULL,
  raised_by   INT NOT NULL REFERENCES users(id),
  reason      TEXT NOT NULL,
  proposed    JSONB NOT NULL DEFAULT '{}'::jsonb,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','upheld','rejected')),
  reviewer_id INT REFERENCES users(id),
  outcome     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- Tamper-evident, append-only ledger of every version of every record.
CREATE TABLE IF NOT EXISTS record_versions (
  id          BIGSERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id   INT NOT NULL,
  version     INT NOT NULL,
  data_json   TEXT NOT NULL,
  reason      TEXT NOT NULL,
  dispute_id  INT,
  actor_id    INT,
  created_iso TEXT NOT NULL,
  prev_hash   TEXT NOT NULL,
  hash        TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  actor_id    INT REFERENCES users(id),
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   INT,
  subject_id  INT,            -- whose data was touched (for "who viewed my data")
  details     TEXT,
  ip          TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id),
  message    TEXT NOT NULL,
  link       TEXT,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sessions (connect-pg-simple). Created here so serverless runtimes never need to create it.
CREATE TABLE IF NOT EXISTS "session" (
  sid    VARCHAR NOT NULL PRIMARY KEY,
  sess   JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON "session" (expire);
DELETE FROM "session" WHERE expire < now();

-- Public listings: an owner or manager can advertise a vacant unit on the public "Homes" page.
ALTER TABLE units ADD COLUMN IF NOT EXISTS listed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE units ADD COLUMN IF NOT EXISTS listing_note TEXT;
ALTER TABLE units ADD COLUMN IF NOT EXISTS listed_at TIMESTAMPTZ;

-- A tenant tells the landlord they are interested in a listed unit (optionally sharing their passport).
CREATE TABLE IF NOT EXISTS listing_interests (
  id          SERIAL PRIMARY KEY,
  unit_id     INT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id   INT NOT NULL REFERENCES users(id),
  message     TEXT,
  consent_id  INT REFERENCES consents(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (unit_id, tenant_id)
);

-- Messages sent from the public contact page, read by administrators.
CREATE TABLE IF NOT EXISTS contact_messages (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  topic       TEXT NOT NULL,
  message     TEXT NOT NULL,
  ip          TEXT,
  handled_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_action_time ON audit_log(action, created_at);
CREATE INDEX IF NOT EXISTS idx_tenancies_tenant ON tenancies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenancies_unit ON tenancies(unit_id);
CREATE INDEX IF NOT EXISTS idx_payments_charge ON payments(charge_id);
CREATE INDEX IF NOT EXISTS idx_disputes_entity ON disputes(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_consents_grantee ON consents(grantee_id);
CREATE INDEX IF NOT EXISTS idx_audit_subject ON audit_log(subject_id);
CREATE INDEX IF NOT EXISTS idx_versions_entity ON record_versions(entity_type, entity_id);

-- The ledger and audit log are append-only: block UPDATE and DELETE at the database level.
CREATE OR REPLACE FUNCTION forbid_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS record_versions_append_only ON record_versions;
CREATE TRIGGER record_versions_append_only BEFORE UPDATE OR DELETE ON record_versions
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

DROP TRIGGER IF EXISTS audit_log_append_only ON audit_log;
CREATE TRIGGER audit_log_append_only BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION forbid_change();
`;
