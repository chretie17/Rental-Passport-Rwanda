// Vercel serverless entry point: the whole Express API runs as one function.
// Run `npm run migrate` (and optionally `npm run seed`) against your Neon database before the first deploy.
const { loadConfig } = require('../src/config');
const { createDb } = require('../src/db');
const { createApp } = require('../src/app');

const config = loadConfig();
const db = createDb(config.databaseUrl);
module.exports = createApp({ db, config });
