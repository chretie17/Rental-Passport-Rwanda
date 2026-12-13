// Vercel serverless entry point: the whole Express API runs as one function.
// Each deploy runs scripts/bootstrap.js first (see vercel.json): it updates the schema and
// loads the demo data only into an empty database.
const { loadConfig } = require('../src/config');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

const config = loadConfig();
const db = createDb(config.databaseUrl);
module.exports = createApp({ db, config });
