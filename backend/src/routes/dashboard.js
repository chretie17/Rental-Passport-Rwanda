const express = require('express');
const { requireLogin } = require('../middleware');
const { buildTenantHistory, portfolioPerformance, defaultRange } = require('../lib/performance');
const { managedPropertyIds } = require('./properties');

module.exports = ({ db }) => {
  const r = express.Router();

  r.get('/dashboard', requireLogin, async (req, res) => {
    const u = req.user;
    const data = { role: u.role };
    if (u.role === 'tenant') {
      const h = await buildTenantHistory(db, u.id);
      data.summary = h.summary;
      data.timeline = h.timeline;
      data.tenancies = h.tenancies.map((t) => ({ id: t.id, property_name: t.property_name, unit_label: t.unit_label, district: t.district,
        start_date: t.start_date, end_date: t.end_date, agreed_rent: t.agreed_rent, level: t.level, onTimeRate: t.summary.onTimeRate }));
      data.activeShares = (await db.one(`SELECT count(*)::int n FROM consents WHERE subject_id=$1 AND revoked_at IS NULL AND expires_at > now()`, [u.id])).n;
      data.pending = await pendingConfirmations(db, u);
    } else if (u.role === 'owner' || u.role === 'manager') {
      const range = defaultRange();
      const perf = await portfolioPerformance(db, await managedPropertyIds(db, u), range.from, range.to);
      data.range = range;
      data.totals = perf.totals;
      data.series = perf.series;
      data.properties = perf.properties.map((p) => ({ id: p.property.id, name: p.property.name, district: p.property.district, units: p.units.length, totals: p.totals }));
      data.propertyCount = perf.properties.length;
      data.pending = await pendingConfirmations(db, u);
    } else if (u.role === 'lender') {
      data.shared = await db.many(
        `SELECT c.id, c.scope, c.subject_id, c.expires_at, c.purpose, s.full_name AS subject_name FROM consents c JOIN users s ON s.id=c.subject_id
         WHERE c.grantee_id=$1 AND c.revoked_at IS NULL AND c.expires_at > now() ORDER BY c.expires_at`, [u.id]);
    } else {
      data.openDisputes = (await db.one(`SELECT count(*)::int n FROM disputes WHERE status='open'`)).n;
      data.pendingEvidence = (await db.one(`SELECT count(*)::int n FROM evidence WHERE status='pending'`)).n;
      data.pendingUsers = (await db.one(`SELECT count(*)::int n FROM users WHERE identity_status='pending'`)).n;
      data.recentDisputes = await db.many(
        `SELECT d.id, d.entity_type, d.entity_id, d.reason, d.created_at, u.full_name AS raised_by_name FROM disputes d
         JOIN users u ON u.id=d.raised_by WHERE d.status='open' ORDER BY d.id DESC LIMIT 5`);
    }
    res.json(data);
  });

  r.get('/notifications', requireLogin, async (req, res) => {
    const items = await db.many('SELECT * FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 100', [req.user.id]);
    await db.query('UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL', [req.user.id]);
    res.json({ items });
  });

  return r;
};

// Records created by the other party that this user may confirm.
async function pendingConfirmations(db, user) {
  const sideFilter = user.role === 'tenant'
    ? 't.tenant_id = $1 AND rec.created_by <> $1'
    : `t.tenant_id <> $1 AND rec.created_by = t.tenant_id AND (p.owner_id = $1 OR EXISTS
        (SELECT 1 FROM property_managers m WHERE m.property_id = p.id AND m.manager_id = $1))`;
  const tenancies = await db.many(
    `SELECT rec.id, t.id AS tenancy_id, p.name AS property_name, u.label AS unit_label, 'tenancy' AS kind,
            rec.agreed_rent AS amount, rec.start_date AS date, cb.full_name AS recorded_by
     FROM tenancies rec JOIN tenancies t ON t.id = rec.id JOIN units u ON u.id=t.unit_id JOIN properties p ON p.id=u.property_id JOIN users cb ON cb.id=rec.created_by
     WHERE rec.confirmed_by IS NULL AND ${sideFilter}`, [user.id]);
  const payments = await db.many(
    `SELECT rec.id, t.id AS tenancy_id, p.name AS property_name, u.label AS unit_label, 'payment' AS kind,
            rec.amount, rec.paid_date AS date, cb.full_name AS recorded_by
     FROM payments rec JOIN tenancies t ON t.id = rec.tenancy_id JOIN units u ON u.id=t.unit_id JOIN properties p ON p.id=u.property_id JOIN users cb ON cb.id=rec.created_by
     WHERE rec.confirmed_by IS NULL AND ${sideFilter}`, [user.id]);
  return [...tenancies, ...payments].sort((a, b) => (a.date < b.date ? 1 : -1));
}
