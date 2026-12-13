// npm run db:setup — creates or updates the tables and loads demo data into an empty database.
// Also runs before each Vercel build with --optional: then a missing or unreachable database
// only prints a warning, and the app sets the database up itself on its first request.
const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');
const { setupDatabase } = require('../server/setup');

const optional = process.argv.includes('--optional');

(async () => {
  if (optional && !process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
    console.warn('[db] No DATABASE_URL yet: skipping database setup. Connect a database (Vercel: Storage > Neon) and redeploy.');
    return;
  }
  const config = loadConfig();
  const db = createDb(config.databaseUrl);
  try {
    await setupDatabase(db, config, (m) => console.log(`[db] ${m}`));
    console.log('[db] Tables are up to date.');
  } finally {
    await db.end();
  }
})().catch((e) => {
  if (optional) { console.warn(`[db] Database setup skipped (${e.message}). The app will retry when it starts.`); return; }
  console.error('[db] Setup failed:', e.message);
  process.exit(1);
});
