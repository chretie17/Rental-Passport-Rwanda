const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const helmet = require('helmet');
const { loadUser, csrfCheck } = require('./middleware');

function createApp({ db, config }) {
  const app = express();
  app.disable('x-powered-by');
  // The Next.js frontend proxies /api to this server, so trust one proxy hop for req.ip and secure cookies.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(session({
    store: new PgSession({ pool: db.pool, createTableIfMissing: true }),
    name: 'rp.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.production, maxAge: 2 * 60 * 60 * 1000 },
  }));
  app.use(loadUser(db));
  app.use(csrfCheck);

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  const ctx = { db, config };
  for (const name of ['auth', 'dashboard', 'properties', 'tenancies', 'evidence', 'disputes', 'consents', 'reports', 'admin']) {
    app.use('/api', require(`./routes/${name}`)(ctx));
  }

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Evidence files must be 5 MB or smaller.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON.' });
    if (!err.expose) console.error(err);
    res.status(err.status || 500).json({ error: err.expose ? err.message : 'Something went wrong.' });
  });
  return app;
}

module.exports = { createApp };
