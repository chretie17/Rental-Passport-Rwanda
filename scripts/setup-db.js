// Database setup, run automatically before every Vercel build (npm run vercel-build),
// or by hand with `npm run db:setup`.
// Creates or updates the tables, and loads the demo data only into an empty database:
// it never wipes a database that already has users in it.
const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');
const { seed, PASSWORD } = require('./seed');

(async () => {
  if (process.env.VERCEL && !process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
    throw new Error('No database connected. In your Vercel project open Storage, connect a Neon database '
      + '(or set DATABASE_URL under Settings > Environment Variables), then redeploy.');
  }
  const config = loadConfig();
  const db = createDb(config.databaseUrl);
  try {
    await db.migrate();
    console.log('[db] Tables are up to date.');
    const { n } = await db.one('SELECT count(*)::int AS n FROM users');
    if (n === 0 && process.env.SEED_DEMO !== 'false') {
      await seed(db, config);
      console.log(`[db] Empty database: loaded the demo accounts (password: ${PASSWORD}).`);
    }
  } finally {
    await db.end();
  }
})().catch((e) => { console.error('[db] Setup failed:', e.message); process.exit(1); });
