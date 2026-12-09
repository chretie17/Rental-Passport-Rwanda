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

function createDb(connectionString) {
  // Small pool on serverless (each function instance holds its own). Use Neon's pooled connection string.
  const pool = new Pool({ connectionString, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 });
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

module.exports = { createDb };
