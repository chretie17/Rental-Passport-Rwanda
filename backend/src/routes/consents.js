const express = require('express');
const { requireLogin, requireRole, requireConfirmed, bad } = require('../middleware');
const { activeConsent } = require('../lib/access');
const { audit, notify } = require('../lib/audit');
const { buildTenantHistory, portfolioPerformance, defaultRange } = require('../lib/performance');
const { str, int, email, HttpError } = require('../lib/validate');

// Who may receive each kind of access.
const SCOPES = {
  tenant_history: { subjectRole: 'tenant', granteeRoles: ['owner', 'manager', 'lender'] },
  portfolio_summary: { subjectRole: 'owner', granteeRoles: ['lender'] },
};

async function lenderSummary(db, ownerId) {
  const ids = (await db.many('SELECT id FROM properties WHERE owner_id=$1 ORDER BY name', [ownerId])).map((r) => r.id);
  const range = defaultRange();
  const perf = await portfolioPerformance(db, ids, range.from, range.to);
  return { range, perf };
}

// Lenders see aggregate figures per property only: no tenant names or personal data.
function lenderView(perf) {
  return {
    totals: perf.totals,
    series: perf.series,
    disputedItems: perf.disputedItems,
    properties: perf.properties.map((p) => ({
      name: p.property.name, district: p.property.district, units: p.units.length, totals: p.totals,
    })),
  };
}

module.exports = ({ db }) => {
  const r = express.Router();

  r.get('/consents', requireRole('tenant', 'owner'), async (req, res) => {
    const scope = req.user.role === 'tenant' ? 'tenant_history' : 'portfolio_summary';
    const consents = await db.many(
      `SELECT c.*, g.full_name AS grantee_name, g.email AS grantee_email, g.role AS grantee_role, g.institution,
         (c.revoked_at IS NULL AND c.expires_at > now()) AS active
       FROM consents c JOIN users g ON g.id=c.grantee_id WHERE c.subject_id=$1 ORDER BY c.id DESC`, [req.user.id]);
    const accessLog = await db.many(
      `SELECT a.*, u.full_name AS actor_name, u.role AS actor_role, u.institution FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id
       WHERE a.subject_id=$1 AND a.actor_id IS DISTINCT FROM $1 ORDER BY a.id DESC LIMIT 200`, [req.user.id]);
    res.json({ consents, accessLog, scope, granteeRoles: SCOPES[scope].granteeRoles });
  });

  r.post('/consents', requireRole('tenant', 'owner'), requireConfirmed, async (req, res) => {
    const scope = req.user.role === 'tenant' ? 'tenant_history' : 'portfolio_summary';
    const mail = email(req.body.grantee_email);
    const days = int(req.body.days);
    const purpose = str(req.body.purpose, 300);
    const grantee = mail ? await db.one('SELECT * FROM users WHERE email=$1 AND active', [mail]) : null;
    let error = null;
    if (!grantee || !SCOPES[scope].granteeRoles.includes(grantee.role)) error = `No eligible account (${SCOPES[scope].granteeRoles.join(', ')}) has that email.`;
    else if (grantee.id === req.user.id) error = 'You cannot grant access to yourself.';
    else if (grantee.identity_status !== 'confirmed') error = 'That account has not had its identity confirmed yet.';
    else if (!days || days < 1 || days > 90) error = 'Access must last between 1 and 90 days.';
    else if (purpose.length < 5) error = 'State the purpose of the access.';
    if (error) bad(error);
    const c = await db.one(
      `INSERT INTO consents (subject_id, grantee_id, scope, purpose, expires_at)
       VALUES ($1,$2,$3,$4, now() + make_interval(days => $5)) RETURNING id, expires_at`,
      [req.user.id, grantee.id, scope, purpose, days]);
    await audit(db, req, 'consent_grant', { entityType: 'consent', entityId: c.id, subjectId: req.user.id, details: { grantee: grantee.id, days } });
    await notify(db, grantee.id, `${req.user.full_name} shared their ${scope === 'tenant_history' ? 'rental history' : 'portfolio summary'} with you for ${days} day(s).`, '/shared');
    res.status(201).json({ id: c.id, message: `Access granted to ${grantee.full_name} for ${days} day(s).` });
  });

  r.post('/consents/:id/revoke', requireRole('tenant', 'owner'), async (req, res) => {
    const c = await db.one(
      `UPDATE consents SET revoked_at=now() WHERE id=$1 AND subject_id=$2 AND revoked_at IS NULL RETURNING *`,
      [int(req.params.id), req.user.id]);
    if (!c) throw new HttpError(404, 'Active consent not found.');
    await audit(db, req, 'consent_revoke', { entityType: 'consent', entityId: c.id, subjectId: req.user.id });
    await notify(db, c.grantee_id, `${req.user.full_name} withdrew your access.`, '/shared');
    res.json({ ok: true, message: 'Access withdrawn. It stops immediately.' });
  });

  // The tenant's own passport.
  r.get('/history', requireRole('tenant'), async (req, res) => {
    const history = await buildTenantHistory(db, req.user.id);
    res.json({ subject: { id: req.user.id, full_name: req.user.full_name }, history });
  });

  r.get('/shared', requireLogin, async (req, res) => {
    const consents = await db.many(
      `SELECT c.*, s.full_name AS subject_name FROM consents c JOIN users s ON s.id=c.subject_id
       WHERE c.grantee_id=$1 AND c.revoked_at IS NULL AND c.expires_at > now() ORDER BY c.expires_at`, [req.user.id]);
    res.json({ consents });
  });

  r.get('/shared/history/:tenantId', requireRole('owner', 'manager', 'lender'), async (req, res) => {
    const tenantId = int(req.params.tenantId);
    const consent = tenantId ? await activeConsent(db, tenantId, req.user.id, 'tenant_history') : null;
    if (!consent) {
      await audit(db, req, 'view_history_denied', { entityType: 'user', entityId: tenantId, subjectId: tenantId });
      throw new HttpError(403, 'You do not have current permission to view this rental history.');
    }
    const subject = await db.one('SELECT id, full_name FROM users WHERE id=$1', [tenantId]);
    const history = await buildTenantHistory(db, tenantId);
    await audit(db, req, 'view_history', { entityType: 'consent', entityId: consent.id, subjectId: tenantId });
    res.json({ subject, history, consent });
  });

  r.get('/shared/portfolio/:ownerId', requireRole('lender'), async (req, res) => {
    const ownerId = int(req.params.ownerId);
    const consent = ownerId ? await activeConsent(db, ownerId, req.user.id, 'portfolio_summary') : null;
    if (!consent) {
      await audit(db, req, 'view_portfolio_denied', { entityType: 'user', entityId: ownerId, subjectId: ownerId });
      throw new HttpError(403, 'You do not have current permission to view this summary.');
    }
    const owner = await db.one('SELECT id, full_name FROM users WHERE id=$1', [ownerId]);
    const { range, perf } = await lenderSummary(db, ownerId);
    await audit(db, req, 'view_portfolio', { entityType: 'consent', entityId: consent.id, subjectId: ownerId });
    res.json({ owner, range, ...lenderView(perf), consent });
  });

  // Owners can preview exactly what a lender would see.
  r.get('/reports/lender-preview', requireRole('owner'), async (req, res) => {
    const { range, perf } = await lenderSummary(db, req.user.id);
    res.json({ owner: { id: req.user.id, full_name: req.user.full_name }, range, ...lenderView(perf), consent: null });
  });

  return r;
};
