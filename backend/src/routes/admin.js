const express = require('express');
const { requireRole } = require('../middleware');
const { verifyChain } = require('../lib/ledger');
const { audit, notify } = require('../lib/audit');
const { decrypt, mask } = require('../lib/security');
const { int, oneOf, HttpError } = require('../lib/validate');

const ROLES = ['tenant', 'owner', 'manager', 'lender', 'reviewer', 'admin'];

module.exports = ({ db, config }) => {
  const r = express.Router();
  const admin = requireRole('admin');

  r.get('/admin/users', admin, async (req, res) => {
    const users = await db.many('SELECT * FROM users ORDER BY (identity_status=\'pending\') DESC, id');
    const out = users.map(({ password_hash, national_id_enc, ...u }) => ({
      ...u,
      // Only the last 4 digits are ever shown, even to administrators.
      national_id_masked: mask(decrypt(national_id_enc, config.dataKey)),
    }));
    res.json({ users: out, roles: ROLES });
  });

  r.post('/admin/users/:id/identity', admin, async (req, res) => {
    const status = oneOf(req.body.status, ['confirmed', 'rejected', 'pending']);
    if (!status) throw new HttpError(400, 'Invalid status.');
    const u = await db.one('UPDATE users SET identity_status=$1 WHERE id=$2 RETURNING id', [status, int(req.params.id)]);
    if (!u) throw new HttpError(404, 'User not found.');
    await audit(db, req, 'identity_' + status, { entityType: 'user', entityId: u.id, subjectId: u.id });
    await notify(db, u.id, `Your identity status is now: ${status}.`);
    res.json({ ok: true, message: 'Identity status updated.' });
  });

  r.post('/admin/users/:id/role', admin, async (req, res) => {
    const role = oneOf(req.body.role, ROLES);
    const id = int(req.params.id);
    if (!role || !id || id === req.user.id) throw new HttpError(400, 'Invalid request (you cannot change your own role).');
    await db.query('UPDATE users SET role=$1 WHERE id=$2', [role, id]);
    await audit(db, req, 'role_change', { entityType: 'user', entityId: id, subjectId: id, details: { role } });
    res.json({ ok: true, message: 'Role updated.' });
  });

  r.post('/admin/users/:id/active', admin, async (req, res) => {
    const id = int(req.params.id);
    if (!id || id === req.user.id) throw new HttpError(400, 'You cannot deactivate yourself.');
    const u = await db.one('UPDATE users SET active = NOT active WHERE id=$1 RETURNING active', [id]);
    if (!u) throw new HttpError(404, 'User not found.');
    await audit(db, req, u.active ? 'user_activate' : 'user_deactivate', { entityType: 'user', entityId: id, subjectId: id });
    res.json({ ok: true, message: u.active ? 'Account activated.' : 'Account deactivated.' });
  });

  r.get('/admin/audit', admin, async (req, res) => {
    const entries = await db.many(
      `SELECT a.*, u.full_name AS actor_name, s.full_name AS subject_name FROM audit_log a
       LEFT JOIN users u ON u.id=a.actor_id LEFT JOIN users s ON s.id=a.subject_id ORDER BY a.id DESC LIMIT 500`);
    res.json({ entries });
  });

  r.get('/admin/integrity', requireRole('admin', 'reviewer'), async (req, res) => {
    const result = await verifyChain(db);
    const recent = await db.many(
      'SELECT v.*, u.full_name AS actor_name FROM record_versions v LEFT JOIN users u ON u.id=v.actor_id ORDER BY v.id DESC LIMIT 100');
    await audit(db, req, 'integrity_check', { details: result });
    res.json({ result, recent });
  });

  return r;
};
