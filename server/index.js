// Used by the route handlers in app/api: one API instance per server process.
// On its first request it makes sure the tables exist (and loads demo data into an empty database).
const { loadConfig, databaseUrl } = require('./config');
const { createDb } = require('./db');
const { createApp } = require('./app');
const { setupDatabase } = require('./setup');

function instance() {
  const g = globalThis;
  if (!g.__rentalPassport) {
    const config = loadConfig();
    const db = createDb(config.databaseUrl);
    g.__rentalPassport = { api: createApp({ db, config }), ready: null, db, config };
  }
  const it = g.__rentalPassport;
  it.ready ??= setupDatabase(it.db, it.config, console.log).catch((e) => { it.ready = null; throw e; });
  return it;
}

function notConnected(e) {
  console.error('Database not ready:', e);
  const missing = !process.env.DATABASE_URL && !process.env.POSTGRES_URL && process.env.VERCEL;
  return Response.json({
    error: missing
      ? 'No database is connected yet. In Vercel open Storage, connect a Neon database, then redeploy.'
      : `The database could not be reached: ${e.message}`,
  }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}

// Next.js route handler: (request) => Response
async function handler(request) {
  const it = instance();
  try { await it.ready; } catch (e) { return notConnected(e); }
  return it.api.fetch(request);
}

module.exports = { handler, databaseUrl };
