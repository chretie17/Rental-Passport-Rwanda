// Builds the API: every endpoint from server/routes, plus the checks that run before each one.
const { createApi } = require('./http');
const { loadUser, csrfCheck } = require('./middleware');

const modules = [
  require('./routes/auth'),
  require('./routes/dashboard'),
  require('./routes/properties'),
  require('./routes/tenancies'),
  require('./routes/evidence'),
  require('./routes/disputes'),
  require('./routes/consents'),
  require('./routes/reports'),
  require('./routes/admin'),
  require('./routes/public'),
  (r) => r.get('/health', (req, res) => res.json({ ok: true })),
];

// Accounts given a one-time password must set their own before doing anything else.
function passwordChangeGate(req, res, next) {
  if (req.user && req.user.must_change_password && !req.path.startsWith('/auth/')) {
    return res.status(403).json({ error: 'Set a new password first.', code: 'MUST_CHANGE_PASSWORD' });
  }
  next();
}

function createApp({ db, config }) {
  return createApi({ db, config, modules, middleware: [loadUser(db), csrfCheck, passwordChangeGate] });
}

module.exports = { createApp };
