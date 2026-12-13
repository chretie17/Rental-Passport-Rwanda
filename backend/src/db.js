const fs = require('fs');
const path = require('path');
const { Pool, types } = require('pg');

// Return DATE columns as 'YYYY-MM-DD' strings (no timezone shifts) and BIGINT as numbers.
types.setTypeParser(1082, (v) => v);
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));

function wrap(runner) {
  return {
    query: (text, params) => runner.query(text, params),
    one: async (text, params) => (await runner.query(text, params)).rows[0] || null,
    many: async (text, params) => (await runner.query(text, params)).rows,
  };
}

// TLS for hosted Postgres. Works with Neon (publicly trusted certificate) and Supabase
// (its own CA: set DATABASE_SSL_CA to the CA certificate from the Supabase dashboard to verify it).
function connectionOptions(connectionString) {
  const url = new URL(connectionString);
  const local = ['localhost', '127.0.0.1', '::1'].includes(url.hostname) || url.hostname.startsWith('/');
  const mode = url.searchParams.get('sslmode');
  url.searchParams.delete('sslmode'); // TLS is configured below, not by the URL
  url.searchParams.delete('pgbouncer');
  url.searchParams.delete('supa'); // added by the Supabase integration; not a Postgres option
  let ssl = false;
  if (process.env.DATABASE_SSL_CA) ssl = { ca: process.env.DATABASE_SSL_CA.replace(/\\n/g, '\n') };
  else if (process.env.DATABASE_SSL === 'no-verify' || /supabase\.(co|com)$/.test(url.hostname)) ssl = { rejectUnauthorized: false };
  else if (process.env.DATABASE_SSL === 'off' || mode === 'disable') ssl = false;
  else if (!local || (mode && mode !== 'prefer')) ssl = true;
  return { connectionString: url.toString(), ssl };
}

function createDb(connectionString) {
  // Small pool on serverless (each function instance holds its own). Use the provider's pooled connection string.
  const pool = new Pool({ ...connectionOptions(connectionString), max: process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? 3 : 10, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });
  const db = wrap(pool);
  db.pool = pool;

  // Run fn inside a transaction; fn receives a db-like object bound to one client.
  db.tx = async (fn) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(wrap(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  };

  db.migrate = async () => {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    // Serialize concurrent migrations (e.g. parallel test files).
    await db.tx(async (t) => {
      await t.query('SELECT pg_advisory_xact_lock(424242)');
      await t.query(sql);
    });
  };

  db.end = () => pool.end();
  return db;
}

module.exports = { createDb, connectionOptions };
