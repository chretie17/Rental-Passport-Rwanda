const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');

(async () => {
  const db = createDb(loadConfig().databaseUrl);
  await db.migrate();
  console.log('Database schema is up to date.');
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
