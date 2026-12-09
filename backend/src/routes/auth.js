const express = require('express');
const bcrypt = require('bcryptjs');
const { encrypt, randomToken } = require('../lib/security');
const { audit } = require('../lib/audit');
const { bad, requireLogin } = require('../middleware');
const { str, email, oneOf, HttpError } = require('../lib/validate');

const SELF_REGISTER_ROLES = ['tenant', 'owner', 'manager', 'lender'];
const MAX_FAILS = 8; // per email per 15 minutes

const regenerate = (req) => new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));

function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) return 'Password must be 8 to 200 characters.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password must contain letters and numbers.';
  return null;
}

module.exports = ({ db, config }) => {
  const r = express.Router();
  const maxFails = config.loginLimit || MAX_FAILS;

  // Current user, CSRF token and unread notification count.
  r.get('/auth/me', async (req, res) => {
    const unread = req.user
      ? (await db.one('SELECT count(*)::int AS n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [req.user.id])).n
      : 0;
    res.json({ user: req.user, csrfToken: req.session.csrf, unread });
  });

  r.post('/auth/login', async (req, res) => {
    const mail = email(req.body.email);
    if (!mail) bad('Enter a valid email address.');
    // Throttle by account in the database, so it holds across serverless instances.
    const fails = await db.one(
      `SELECT count(*)::int n FROM audit_log WHERE action='login_failed' AND details=$1 AND created_at > now() - interval '15 minutes'`,
      [JSON.stringify({ email: mail })]);
    if (fails.n >= maxFails) throw new HttpError(429, 'Too many failed attempts for this account. Try again in 15 minutes.');
    const user = await db.one('SELECT * FROM users WHERE email=$1', [mail]);
    const ok = user && (await bcrypt.compare(str(req.body.password, 200), user.password_hash));
    if (!ok) {
      await audit(db, req, 'login_failed', { details: { email: mail } });
      throw new HttpError(401, 'Email or password is incorrect.');
    }
    if (!user.active) throw new HttpError(403, 'This account has been deactivated. Contact the administrator.');
    await regenerate(req); // new session id prevents session fixation
    req.session.userId = user.id;
    req.session.csrf = randomToken(24);
    req.user = user;
    await db.query('UPDATE users SET last_login_at=now() WHERE id=$1', [user.id]);
    await audit(db, req, 'login', { entityType: 'user', entityId: user.id });
    res.json({ ok: true, csrfToken: req.session.csrf, role: user.role, mustChangePassword: user.must_change_password });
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
    if (!form.full_name) bad('Full name is required.');
    if (!form.email) bad('A valid email is required.');
    if (!form.role) bad('Choose a role.');
    if (form.role === 'lender' && !form.institution) bad('Lenders must give their bank or microfinance institution.');
    const problem = passwordProblem(req.body.password);
    if (problem) bad(problem);
    if (form.national_id && !/^[0-9]{16}$/.test(form.national_id)) bad('National ID must be 16 digits.');
    if (await db.one('SELECT 1 FROM users WHERE email=$1', [form.email])) bad('An account with this email already exists.');
    const hash = await bcrypt.hash(req.body.password, 12);
    const user = await db.one(
      `INSERT INTO users (full_name, email, phone, national_id_enc, role, institution, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [form.full_name, form.email, form.phone || null, encrypt(form.national_id, config.dataKey), form.role,
        form.role === 'lender' ? form.institution : null, hash]);
    await audit(db, req, 'register', { entityType: 'user', entityId: user.id, subjectId: user.id });
    const admins = await db.many(`SELECT id FROM users WHERE role='admin' AND active`);
    for (const a of admins) {
      await db.query('INSERT INTO notifications (user_id, message, link) VALUES ($1,$2,$3)',
        [a.id, `New ${form.role} account to verify: ${form.full_name}.`, '/admin/users']);
    }
    res.status(201).json({ ok: true, message: 'Account created. You can sign in now; an administrator will confirm your identity before you can act on records.' });
  });

  r.post('/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('rp.sid');
      res.json({ ok: true });
    });
  });

  r.post('/auth/password', requireLogin, async (req, res) => {
    const user = await db.one('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
    if (!(await bcrypt.compare(str(req.body.current_password, 200), user.password_hash))) bad('Your current password is incorrect.');
    const problem = passwordProblem(req.body.new_password);
    if (problem) bad(problem);
    if (req.body.new_password === req.body.current_password) bad('Choose a password different from the current one.');
    await db.query('UPDATE users SET password_hash=$1, must_change_password=FALSE WHERE id=$2', [await bcrypt.hash(req.body.new_password, 12), req.user.id]);
    // Sign out every other session of this user.
    await db.query(`DELETE FROM "session" WHERE (sess->>'userId')::int = $1 AND sid <> $2`, [req.user.id, req.sessionID]);
    await audit(db, req, 'password_change', { entityType: 'user', entityId: req.user.id, subjectId: req.user.id });
    res.json({ ok: true, message: 'Password changed. Your other sessions were signed out.' });
  });

  r.post('/auth/profile', requireLogin, async (req, res) => {
    const name = str(req.body.full_name, 120);
    if (!name) bad('Full name is required.');
    await db.query('UPDATE users SET full_name=$1, phone=$2 WHERE id=$3', [name, str(req.body.phone, 30) || null, req.user.id]);
    await audit(db, req, 'profile_update', { entityType: 'user', entityId: req.user.id, subjectId: req.user.id });
    res.json({ ok: true, message: 'Profile updated.' });
  });

  return r;
};

module.exports.passwordProblem = passwordProblem;
