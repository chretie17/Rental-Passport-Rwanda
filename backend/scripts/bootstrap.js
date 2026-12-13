// Deploy-time setup (Vercel and Netlify run this during each build):
// brings the schema up to date, and loads the demo data only into an empty database.
// It never wipes a database that already has users in it.
const { loadConfig, databaseUrlFromEnv } = require('../src/config');
const { createDb } = require('../src/db');
const { seed, PASSWORD } = require('./seed');

(async () => {
  if (!databaseUrlFromEnv()) {
    if (process.env.VERCEL) {
      throw new Error('No database connected. In this Vercel project, open Storage and connect a Neon (or Supabase) database, '
        + 'or set DATABASE_URL under Settings > Environment Variables, then redeploy.');
    }
    console.warn('[bootstrap] No database configured (DATABASE_URL, POSTGRES_URL or Netlify DB): skipping migration. Sign-in will not work until one is added.');
    return;
  }
  const config = loadConfig();
  const db = createDb(config.databaseUrl);
  try {
    await db.migrate();
    console.log('[bootstrap] Database schema is up to date.');
    const { n } = await db.one('SELECT count(*)::int AS n FROM users');
    if (n === 0 && process.env.SEED_DEMO !== 'false') {
      await seed(db, config);
      console.log(`[bootstrap] Empty database: loaded the simulated demo data (password for every demo account: ${PASSWORD}).`);
    }
  } finally {
    await db.end();
  }
})().catch((e) => { console.error('[bootstrap] Failed:', e.message); process.exit(1); });
