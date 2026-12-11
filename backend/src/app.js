const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const helmet = require('helmet');
const { loadUser, csrfCheck } = require('./middleware');

function createApp({ db, config }) {
  const app = express();
  app.disable('x-powered-by');
  // The Next.js frontend proxies /api to this server, so trust one proxy hop for req.ip and secure cookies.
  app.set('trust proxy', true);

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(session({
    store: new PgSession({ pool: db.pool, tableName: 'session', createTableIfMissing: false, pruneSessionInterval: config.serverless ? false : 15 * 60 }),
    name: 'rp.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.production, maxAge: 2 * 60 * 60 * 1000 },
  }));
  app.use(loadUser(db));
  app.use(csrfCheck);
  // Accounts given a one-time password must set their own before doing anything else.
  app.use('/api', (req, res, next) => {
    if (req.user && req.user.must_change_password && !req.path.startsWith('/auth/')) {
      return res.status(403).json({ error: 'Set a new password first.', code: 'MUST_CHANGE_PASSWORD' });
    }
    next();
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  const ctx = { db, config };
  for (const name of ['auth', 'dashboard', 'properties', 'tenancies', 'evidence', 'disputes', 'consents', 'reports', 'admin', 'public']) {
    app.use('/api', require(`./routes/${name}`)(ctx));
  }

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Evidence files must be 4 MB or smaller.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON.' });
    if (!err.expose) console.error(err);
    res.status(err.status || 500).json({ error: err.expose ? err.message : 'Something went wrong.' });
  });
  return app;
}

module.exports = { createApp };
