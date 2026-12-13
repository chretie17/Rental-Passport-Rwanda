// Creates or updates the tables, and loads the demo data only into an empty database.
// It never wipes a database that already has users in it. Set SEED_DEMO=false to skip demo data.
const { seed, PASSWORD } = require('./seed');

async function setupDatabase(db, config, log = () => {}) {
  await db.migrate();
  const { n } = await db.one('SELECT count(*)::int AS n FROM users');
  if (n === 0 && process.env.SEED_DEMO !== 'false') {
    await seed(db, config);
    log(`Empty database: loaded the demo accounts (password: ${PASSWORD}).`);
  }
}

module.exports = { setupDatabase };
