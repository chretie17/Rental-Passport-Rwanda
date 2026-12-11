const express = require('express');
const bcrypt = require('bcryptjs');
const { requireRole, bad } = require('../middleware');
const { verifyChain } = require('../lib/ledger');
const { audit, notify } = require('../lib/audit');
const { decrypt, mask, randomToken } = require('../lib/security');
const { str, int, email, oneOf, HttpError } = require('../lib/validate');

const ROLES = ['tenant', 'owner', 'manager', 'lender', 'reviewer', 'admin'];

// Readable one-time password, e.g. "Rp-7f3a9c2e41".
const tempPassword = () => `Rp-${randomToken(5)}`;

const killSessions = (db, userId) => db.query(`DELETE FROM "session" WHERE (sess->>'userId')::int = $1`, [userId]);

module.exports = ({ db, config }) => {
  const r = express.Router();
  const admin = requireRole('admin');

  // Platform overview for the admin console.
  r.get('/admin/stats', admin, async (req, res) => {
    const one = async (sql, p) => (await db.one(sql, p)).n;
    const byRole = await db.many(`SELECT role, count(*)::int n FROM users GROUP BY role ORDER BY role`);
    const stats = {
      users: await one(`SELECT count(*)::int n FROM users`),
      pendingUsers: await one(`SELECT count(*)::int n FROM users WHERE identity_status='pending'`),
      inactiveUsers: await one(`SELECT count(*)::int n FROM users WHERE NOT active`),
      properties: await one(`SELECT count(*)::int n FROM properties`),
      units: await one(`SELECT count(*)::int n FROM units`),
      activeTenancies: await one(`SELECT count(*)::int n FROM tenancies WHERE start_date <= current_date AND (end_date IS NULL OR end_date >= current_date)`),
      tenancies: await one(`SELECT count(*)::int n FROM tenancies`),
      payments: await one(`SELECT count(*)::int n FROM payments`),
      verifiedPayments: await one(`SELECT count(*)::int n FROM payments WHERE confirmed_by IS NOT NULL OR evidence_verified`),
      openDisputes: await one(`SELECT count(*)::int n FROM disputes WHERE status='open'`),
      resolvedDisputes: await one(`SELECT count(*)::int n FROM disputes WHERE status<>'open'`),
      pendingEvidence: await one(`SELECT count(*)::int n FROM evidence WHERE status='pending'`),
      activeConsents: await one(`SELECT count(*)::int n FROM consents WHERE revoked_at IS NULL AND expires_at > now()`),
      ledgerEntries: await one(`SELECT count(*)::int n FROM record_versions`),
      failedLogins24h: await one(`SELECT count(*)::int n FROM audit_log WHERE action='login_failed' AND created_at > now() - interval '24 hours'`),
    };
    // Payment volume per month over the last 12 months, split by verification.
    const volume = await db.many(
      `SELECT to_char(m, 'YYYY-MM') AS period,
         COALESCE(sum(p.amount) FILTER (WHERE p.confirmed_by IS NOT NULL OR p.evidence_verified), 0)::bigint AS verified,
         COALESCE(sum(p.amount) FILTER (WHERE p.confirmed_by IS NULL AND NOT p.evidence_verified), 0)::bigint AS unverified
       FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
       LEFT JOIN payments p ON date_trunc('month', p.paid_date) = m
       GROUP BY m ORDER BY m`);
    const signups = await db.many(
      `SELECT to_char(m, 'YYYY-MM') AS period, count(u.id)::int AS n
       FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
       LEFT JOIN users u ON date_trunc('month', u.created_at) = m GROUP BY m ORDER BY m`);
    const recent = await db.many(
      `SELECT a.id, a.action, a.entity_type, a.entity_id, a.created_at, u.full_name AS actor_name
       FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 8`);
    const pending = await db.many(
      `SELECT id, full_name, email, role, created_at FROM users WHERE identity_status='pending' ORDER BY id DESC LIMIT 6`);
    res.json({ stats, byRole, volume, signups, recent, pending });
  });

  r.get('/admin/users', admin, async (req, res) => {
    const users = await db.many(`SELECT * FROM users ORDER BY (identity_status='pending') DESC, id DESC`);
    const out = users.map(({ password_hash, national_id_enc, ...u }) => ({
      ...u,
      // Only the last 4 digits are ever shown, even to administrators.
      national_id_masked: mask(decrypt(national_id_enc, config.dataKey)),
    }));
    res.json({ users: out, roles: ROLES });
  });

  // Admins create staff (reviewers, admins) or any other account, with a one-time password.
  r.post('/admin/users', admin, async (req, res) => {
    const name = str(req.body.full_name, 120);
    const mail = email(req.body.email);
    const role = oneOf(req.body.role, ROLES);
    if (!name || !mail || !role) bad('Name, a valid email and a role are required.');
    if (role === 'lender' && !str(req.body.institution, 120)) bad('Lenders need an institution.');
    if (await db.one('SELECT 1 FROM users WHERE email=$1', [mail])) bad('An account with this email already exists.');
    const pw = tempPassword();
    const u = await db.one(
      `INSERT INTO users (full_name, email, phone, role, institution, identity_status, password_hash, must_change_password)
       VALUES ($1,$2,$3,$4,$5,'confirmed',$6,TRUE) RETURNING id`,
      [name, mail, str(req.body.phone, 30) || null, role, str(req.body.institution, 120) || null, await bcrypt.hash(pw, 12)]);
    await audit(db, req, 'user_create', { entityType: 'user', entityId: u.id, subjectId: u.id, details: { role } });
    res.status(201).json({ id: u.id, tempPassword: pw, message: `Account created for ${name}. Share the one-time password securely; they must change it at first sign-in.` });
  });

  r.post('/admin/users/:id/identity', admin, async (req, res) => {
    const status = oneOf(req.body.status, ['confirmed', 'rejected', 'pending']);
    if (!status) bad('Invalid status.');
    const u = await db.one('UPDATE users SET identity_status=$1 WHERE id=$2 RETURNING id', [status, int(req.params.id)]);
    if (!u) throw new HttpError(404, 'User not found.');
    await audit(db, req, `identity_${status}`, { entityType: 'user', entityId: u.id, subjectId: u.id });
    await notify(db, u.id, status === 'confirmed' ? 'Your identity has been confirmed. You can now create, confirm and share records.' : `Your identity status is now: ${status}.`);
    res.json({ ok: true, message: `Identity ${status}.` });
  });

  r.post('/admin/users/:id/role', admin, async (req, res) => {
    const role = oneOf(req.body.role, ROLES);
    const id = int(req.params.id);
    if (!role || !id) bad('Invalid role.');
    if (id === req.user.id) bad('You cannot change your own role.');
    await db.query('UPDATE users SET role=$1 WHERE id=$2', [role, id]);
    await killSessions(db, id);
    await audit(db, req, 'role_change', { entityType: 'user', entityId: id, subjectId: id, details: { role } });
    res.json({ ok: true, message: 'Role updated. The user was signed out.' });
  });

  r.post('/admin/users/:id/active', admin, async (req, res) => {
    const id = int(req.params.id);
    if (!id || id === req.user.id) bad('You cannot deactivate yourself.');
    const u = await db.one('UPDATE users SET active = NOT active WHERE id=$1 RETURNING active', [id]);
    if (!u) throw new HttpError(404, 'User not found.');
    if (!u.active) await killSessions(db, id);
    await audit(db, req, u.active ? 'user_activate' : 'user_deactivate', { entityType: 'user', entityId: id, subjectId: id });
    res.json({ ok: true, message: u.active ? 'Account activated.' : 'Account deactivated and signed out.' });
  });

  r.post('/admin/users/:id/reset-password', admin, async (req, res) => {
    const id = int(req.params.id);
    if (!id || id === req.user.id) bad('Use your profile page to change your own password.');
    const pw = tempPassword();
    const u = await db.one('UPDATE users SET password_hash=$1, must_change_password=TRUE WHERE id=$2 RETURNING full_name', [await bcrypt.hash(pw, 12), id]);
    if (!u) throw new HttpError(404, 'User not found.');
    await killSessions(db, id);
    await audit(db, req, 'password_reset', { entityType: 'user', entityId: id, subjectId: id });
    res.json({ ok: true, tempPassword: pw, message: `Password reset for ${u.full_name}. Share the one-time password securely.` });
  });

  r.get('/admin/consents', admin, async (req, res) => {
    const consents = await db.many(
      `SELECT c.*, s.full_name AS subject_name, g.full_name AS grantee_name, g.role AS grantee_role, g.institution,
         (c.revoked_at IS NULL AND c.expires_at > now()) AS active
       FROM consents c JOIN users s ON s.id=c.subject_id JOIN users g ON g.id=c.grantee_id ORDER BY c.id DESC LIMIT 500`);
    res.json({ consents });
  });

  r.get('/admin/audit', admin, async (req, res) => {
    const action = str(req.query.action, 60);
    const q = str(req.query.q, 100);
    const entries = await db.many(
      `SELECT a.*, u.full_name AS actor_name, u.email AS actor_email, s.full_name AS subject_name FROM audit_log a
       LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN users s ON s.id=a.subject_id
       WHERE ($1 = '' OR a.action LIKE $1 || '%')
         AND ($2 = '' OR u.full_name ILIKE '%' || $2 || '%' OR u.email ILIKE '%' || $2 || '%' OR s.full_name ILIKE '%' || $2 || '%' OR a.details ILIKE '%' || $2 || '%')
       ORDER BY a.id DESC LIMIT 500`, [action, q]);
    const actions = (await db.many('SELECT DISTINCT action FROM audit_log ORDER BY action')).map((x) => x.action);
    res.json({ entries, actions });
  });

  r.get('/admin/messages', admin, async (req, res) => {
    const messages = await db.many('SELECT id, name, email, topic, message, handled_at, created_at FROM contact_messages ORDER BY (handled_at IS NULL) DESC, id DESC LIMIT 300');
    res.json({ messages });
  });

  r.post('/admin/messages/:id/handled', admin, async (req, res) => {
    const m = await db.one('UPDATE contact_messages SET handled_at=now() WHERE id=$1 AND handled_at IS NULL RETURNING id', [int(req.params.id)]);
    if (!m) throw new HttpError(404, 'Message not found or already handled.');
    await audit(db, req, 'contact_handled', { entityType: 'contact_message', entityId: m.id });
    res.json({ ok: true, message: 'Marked as handled.' });
  });

  r.get('/admin/integrity', requireRole('admin', 'reviewer'), async (req, res) => {
    const result = await verifyChain(db);
    const recent = await db.many(
      'SELECT v.id, v.entity_type, v.entity_id, v.version, v.reason, v.dispute_id, v.created_iso, v.hash, v.prev_hash, u.full_name AS actor_name FROM record_versions v LEFT JOIN users u ON u.id=v.actor_id ORDER BY v.id DESC LIMIT 100');
    await audit(db, req, 'integrity_check', { details: { ok: result.ok, checked: result.checked } });
    res.json({ result, recent });
  });

  return r;
};
