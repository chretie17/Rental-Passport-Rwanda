// npm run db:reset — erases everything and reloads the simulated demo data.
const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');
const { seed, PASSWORD } = require('../server/seed');

module.exports = { seed, PASSWORD };

if (require.main === module) {
  (async () => {
    const config = loadConfig();
    const db = createDb(config.databaseUrl);
    await db.migrate();
    await seed(db, config);
    console.log('Simulated demo data loaded. All accounts use the password:', PASSWORD);
    console.log('Accounts: admin, reviewer, owner, owner2, manager, alice, eric, grace, samuel, lender, newuser  (@demo.rw)');
    await db.end();
  })().catch((e) => { console.error(e); process.exit(1); });
}
