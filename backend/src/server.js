const { loadConfig } = require('./config');
const { createDb } = require('./db');
const { createApp } = require('./app');

(async () => {
  const config = loadConfig();
  const db = createDb(config.databaseUrl);
  await db.migrate();
  const app = createApp({ db, config });
  app.listen(config.port, () => {
    console.log(`Rental Passport Rwanda running on http://localhost:${config.port}`);
  });
})().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
