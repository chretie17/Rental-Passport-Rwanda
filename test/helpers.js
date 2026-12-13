const request = require('./client');
const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');
const { createApp } = require('../server/app');
const { seed, PASSWORD } = require('../scripts/seed');

const TEST_DB = process.env.TEST_DATABASE_URL || 'postgres://rp:rp@localhost:5432/rental_passport_test';

async function setup() {
  const config = loadConfig({ databaseUrl: TEST_DB, loginLimit: 10000 });
  const db = createDb(TEST_DB);
  await db.migrate();
  const users = await seed(db, config);
  const app = createApp({ db, config });
  return { db, app, users, config };
}

// A signed-in client that sends the CSRF token on every state-changing request.
async function login(app, who) {
  const agent = request.agent(app);
  let { body } = await agent.get('/api/auth/me');
  const res = await agent.post('/api/auth/login').set('X-CSRF-Token', body.csrfToken)
    .send({ email: `${who}@demo.rw`, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login ${who} failed: ${res.status} ${JSON.stringify(res.body)}`);
  const token = res.body.csrfToken;
  return {
    get: (url) => agent.get(url),
    post: (url, data = {}) => agent.post(url).set('X-CSRF-Token', token).send(data),
    upload: (url, buf, name) => agent.post(url).set('X-CSRF-Token', token).attach('file', buf, name),
    del: (url) => agent.delete(url).set('X-CSRF-Token', token),
  };
}

module.exports = { setup, login, request };
