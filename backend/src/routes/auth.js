const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { encrypt } = require('../lib/security');
const { audit } = require('../lib/audit');
const { bad } = require('../middleware');
const { str, email, oneOf } = require('../lib/validate');

const SELF_REGISTER_ROLES = ['tenant', 'owner', 'manager', 'lender'];

module.exports = ({ db, config }) => {
  const r = express.Router();
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: config.loginLimit || 20, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' } });

  // Current user, CSRF token and unread notification count.
  r.get('/auth/me', async (req, res) => {
    const unread = req.user
      ? (await db.one('SELECT count(*)::int AS n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [req.user.id])).n
      : 0;
    res.json({ user: req.user, csrfToken: req.session.csrf, unread });
  });

  r.post('/auth/login', loginLimiter, async (req, res) => {
    const mail = email(req.body.email);
    const user = mail ? await db.one('SELECT * FROM users WHERE email=$1', [mail]) : null;
    const ok = user && user.active && (await bcrypt.compare(str(req.body.password, 200), user.password_hash));
    if (!ok) {
      await audit(db, req, 'login_failed', { details: { email: mail } });
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    // New session id on login prevents session fixation.
    await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));
    req.session.userId = user.id;
    req.session.csrf = require('../lib/security').randomToken(24);
    req.user = user;
    await audit(db, req, 'login', { entityType: 'user', entityId: user.id });
    res.json({ ok: true, csrfToken: req.session.csrf });
  });

  r.post('/auth/register', async (req, res) => {
    const form = {
      full_name: str(req.body.full_name, 120),
      email: email(req.body.email),
      phone: str(req.body.phone, 30),
      national_id: str(req.body.national_id, 30),
      role: oneOf(req.body.role, SELF_REGISTER_ROLES),
      institution: str(req.body.institution, 120),
    };
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!form.full_name) bad('Full name is required.');
    if (!form.email) bad('A valid email is required.');
    if (!form.role) bad('Choose a role.');
    if (form.role === 'lender' && !form.institution) bad('Lenders must give their bank or microfinance institution.');
    if (password.length < 8 || password.length > 200) bad('Password must be 8 to 200 characters.');
    if (form.national_id && !/^[0-9]{16}$/.test(form.national_id)) bad('National ID must be 16 digits.');
    if (await db.one('SELECT 1 FROM users WHERE email=$1', [form.email])) bad('An account with this email already exists.');
    const hash = await bcrypt.hash(password, 12);
    const user = await db.one(
      `INSERT INTO users (full_name, email, phone, national_id_enc, role, institution, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [form.full_name, form.email, form.phone || null, encrypt(form.national_id, config.dataKey), form.role,
        form.role === 'lender' ? form.institution : null, hash]);
    await audit(db, req, 'register', { entityType: 'user', entityId: user.id, subjectId: user.id });
    res.status(201).json({ ok: true, message: 'Account created. An administrator must confirm your identity before you can act on records.' });
  });

  r.post('/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('rp.sid');
      res.json({ ok: true });
    });
  });

  return r;
};
