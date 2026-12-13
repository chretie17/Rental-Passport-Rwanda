const { randomToken, safeEqual } = require('./lib/security');
const { HttpError } = require('./lib/validate');

function loadUser(db) {
  return async (req, res, next) => {
    req.user = null;
    if (req.session.userId) {
      const user = await db.one(
        'SELECT id, full_name, email, phone, role, institution, identity_status, active, must_change_password, last_login_at, created_at FROM users WHERE id=$1', [req.session.userId]);
      if (user && user.active) req.user = user;
      else delete req.session.userId;
    }
    if (!req.session.csrf) req.session.csrf = randomToken(24);
    next();
  };
}

// CSRF: every state-changing request must carry the session's token in the X-CSRF-Token header.
// A cross-site page cannot read the token, nor set custom headers without a CORS preflight we never allow.
function csrfCheck(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!safeEqual(req.get('x-csrf-token'), req.session.csrf)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token. Reload the page and try again.' });
  }
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Your role does not allow this action.' });
    next();
  };
}

// Accounts must have their identity confirmed by an administrator before they act on records.
function requireConfirmed(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  if (req.user.identity_status !== 'confirmed') {
    return res.status(403).json({ error: 'Your identity has not been confirmed by an administrator yet, so you cannot do this.' });
  }
  next();
}

// Throw a 400 with a readable message.
const bad = (message) => { throw new HttpError(400, message); };

module.exports = { loadUser, csrfCheck, requireLogin, requireRole, requireConfirmed, bad };
