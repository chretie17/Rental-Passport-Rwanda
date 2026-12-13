// Used by the route handlers in app/api: one API instance per server process.
const { loadConfig } = require('./config');
const { createDb } = require('./db');
const { createApp } = require('./app');

function api() {
  if (!globalThis.__rentalPassportApi) {
    const config = loadConfig();
    globalThis.__rentalPassportApi = createApp({ db: createDb(config.databaseUrl), config });
  }
  return globalThis.__rentalPassportApi;
}

// Next.js route handler: (request) => Response
const handler = (request) => api().fetch(request);

module.exports = { handler };
