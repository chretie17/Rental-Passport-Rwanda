const express = require('express');
const { requireLogin, requireRole, requireConfirmed, bad } = require('../middleware');
const { getTenancy, tenancySide, landlordSideIds, openDispute } = require('../lib/access');
const { appendVersion, historyOf } = require('../lib/ledger');
const { audit, notify } = require('../lib/audit');
const { ensureCharges } = require('../lib/performance');
const { str, int, money, oneOf, HttpError } = require('../lib/validate');
const { isDate, today, periodOf } = require('../lib/dates');

module.exports = ({ db }) => {
  const r = express.Router();

  async function resolveEntity(entityType, entityId) {
    if (entityType === 'tenancy') {
      const tenancy = await getTenancy(db, entityId);
      return { record: tenancy, tenancy };
    }
    const record = await db.one('SELECT * FROM payments WHERE id=$1', [entityId]);
    if (record) return { record, tenancy: await getTenancy(db, record.tenancy_id) };
    // A voided payment: fall back to its last ledger version.
    const last = await db.one(`SELECT data_json FROM record_versions WHERE entity_type='payment' AND entity_id=$1 ORDER BY id DESC LIMIT 1`, [entityId]);
    const data = last ? JSON.parse(last.data_json) : null;
    return { record: null, tenancy: data ? await getTenancy(db, data.tenancy_id) : null };
  }

  async function partiesOf(tenancy) {
    return [tenancy.tenant_id, ...(await landlordSideIds(db, tenancy.property_id))];
  }

  // Either party raises a dispute on a tenancy or a payment.
  r.post('/records/:type/:id/disputes', requireLogin, requireConfirmed, async (req, res) => {
    const entityType = oneOf(req.params.type, ['tenancy', 'payment']);
    const entityId = int(req.params.id);
    const { record, tenancy } = entityType && entityId ? await resolveEntity(entityType, entityId) : {};
    const side = await tenancySide(db, req.user, tenancy);
    if (!record || !['tenant', 'landlord'].includes(side)) throw new HttpError(404, 'Record not found.');
    const reason = str(req.body.reason, 1000);
    if (reason.length < 10) bad('Explain the problem in at least 10 characters.');
    if (await openDispute(db, entityType, entityId)) bad('There is already an open dispute on this record.');
    const proposed = {};
    if (entityType === 'payment') {
      if (req.body.void === true || req.body.void === 'yes') proposed.void = true;
      if (money(req.body.amount)) proposed.amount = money(req.body.amount);
      if (isDate(req.body.paid_date)) proposed.paid_date = req.body.paid_date;
    } else {
      if (money(req.body.agreed_rent)) proposed.agreed_rent = money(req.body.agreed_rent);
      if (isDate(req.body.start_date)) proposed.start_date = req.body.start_date;
      if (isDate(req.body.end_date)) proposed.end_date = req.body.end_date;
    }
    const d = await db.one(
      'INSERT INTO disputes (entity_type, entity_id, raised_by, reason, proposed) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [entityType, entityId, req.user.id, reason, JSON.stringify(proposed)]);
    await audit(db, req, 'dispute_open', { entityType, entityId, subjectId: tenancy.tenant_id, details: { dispute: d.id } });
    for (const id of await partiesOf(tenancy)) {
      if (id !== req.user.id) await notify(db, id, `A dispute was raised on a ${entityType} at ${tenancy.property_name}. It is excluded from performance figures until reviewed.`, `/disputes/${d.id}`);
    }
    for (const rv of await db.many(`SELECT id FROM users WHERE role='reviewer' AND active`)) {
      await notify(db, rv.id, `New dispute #${d.id} to review.`, `/disputes/${d.id}`);
    }
    res.status(201).json({ id: d.id, message: 'Dispute raised. The record is marked as disputed until a reviewer decides.' });
  });

  r.get('/disputes', requireLogin, async (req, res) => {
    const staff = ['reviewer', 'admin'].includes(req.user.role);
    const disputes = await db.many(
      `SELECT d.*, u.full_name AS raised_by_name FROM disputes d JOIN users u ON u.id=d.raised_by
       WHERE $2::boolean OR d.raised_by=$1 OR EXISTS (
         SELECT 1 FROM tenancies t JOIN units un ON un.id=t.unit_id JOIN properties p ON p.id=un.property_id
         WHERE t.id = CASE WHEN d.entity_type='tenancy' THEN d.entity_id
                           ELSE (SELECT tenancy_id FROM payments WHERE id=d.entity_id) END
           AND (t.tenant_id=$1 OR p.owner_id=$1 OR EXISTS (SELECT 1 FROM property_managers m WHERE m.property_id=p.id AND m.manager_id=$1)))
       ORDER BY (d.status='open') DESC, d.id DESC LIMIT 300`, [req.user.id, staff]);
    res.json({ disputes });
  });

  r.get('/disputes/:id', requireLogin, async (req, res) => {
    const dispute = await db.one(
      `SELECT d.*, u.full_name AS raised_by_name, rv.full_name AS reviewer_name FROM disputes d
       JOIN users u ON u.id=d.raised_by LEFT JOIN users rv ON rv.id=d.reviewer_id WHERE d.id=$1`, [int(req.params.id)]);
    const { record, tenancy } = dispute ? await resolveEntity(dispute.entity_type, dispute.entity_id) : {};
    const side = await tenancySide(db, req.user, tenancy);
    if (!dispute || !side) throw new HttpError(404, 'Dispute not found.');
    const versions = await historyOf(db, dispute.entity_type, dispute.entity_id);
    const evidence = await db.many(`SELECT id, original_name, mime, status, description, created_at FROM evidence WHERE entity_type=$1 AND entity_id=$2 ORDER BY id`, [dispute.entity_type, dispute.entity_id]);
    res.json({ dispute, record, tenancy, side, versions, evidence, canResolve: req.user.role === 'reviewer' && dispute.status === 'open' });
  });

  // A reviewer decides. Corrections are applied as a new version linked to the dispute.
  r.post('/disputes/:id/resolve', requireRole('reviewer'), requireConfirmed, async (req, res) => {
    const dispute = await db.one(`SELECT * FROM disputes WHERE id=$1 AND status='open'`, [int(req.params.id)]);
    if (!dispute) throw new HttpError(404, 'Open dispute not found.');
    const decision = oneOf(req.body.decision, ['upheld', 'rejected']);
    const outcome = str(req.body.outcome, 1000);
    if (!decision || outcome.length < 5) bad('Choose a decision and explain the outcome.');
    const { record, tenancy } = await resolveEntity(dispute.entity_type, dispute.entity_id);
    if (!record) throw new HttpError(409, 'The disputed record no longer exists.');

    let error = null;
    await db.tx(async (t) => {
      if (decision === 'upheld') {
        if (dispute.entity_type === 'payment') {
          if (req.body.void === true || req.body.void === 'yes') {
            await appendVersion(t, { entityType: 'payment', entityId: record.id, version: record.version + 1,
              data: { ...record, voided: true }, reason: 'voided by dispute decision', disputeId: dispute.id, actorId: req.user.id });
            await t.query('DELETE FROM payments WHERE id=$1', [record.id]);
          } else {
            const amount = money(req.body.amount) || record.amount;
            const paidDate = isDate(req.body.paid_date) && req.body.paid_date <= today() ? req.body.paid_date : record.paid_date;
            const row = await t.one(
              `UPDATE payments SET amount=$1, paid_date=$2, confirmed_by=NULL, confirmed_at=NULL, evidence_verified=TRUE,
                 version=version+1 WHERE id=$3 RETURNING *`, [amount, paidDate, record.id]);
            await appendVersion(t, { entityType: 'payment', entityId: row.id, version: row.version, data: row,
              reason: 'corrected by dispute decision', disputeId: dispute.id, actorId: req.user.id });
          }
        } else {
          const rent = money(req.body.agreed_rent) || record.agreed_rent;
          const start = isDate(req.body.start_date) ? req.body.start_date : record.start_date;
          const end = isDate(req.body.end_date) ? req.body.end_date : record.end_date;
          if (end && end < start) { error = 'End date must be on or after start date.'; return; }
          const row = await t.one(
            `UPDATE tenancies SET agreed_rent=$1, start_date=$2, end_date=$3, confirmed_by=NULL, confirmed_at=NULL,
               evidence_verified=TRUE, version=version+1 WHERE id=$4 RETURNING *`, [rent, start, end, record.id]);
          // Monthly charges follow the corrected terms.
          await t.query('UPDATE rent_charges SET amount_due=$1 WHERE tenancy_id=$2', [rent, row.id]);
          await t.query(`DELETE FROM rent_charges c WHERE c.tenancy_id=$1 AND (c.period < $2 OR ($3::text IS NOT NULL AND c.period > $3))
                         AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.charge_id=c.id)`,
          [row.id, periodOf(start), end ? periodOf(end) : null]);
          await ensureCharges(t, row);
          await appendVersion(t, { entityType: 'tenancy', entityId: row.id, version: row.version, data: row,
            reason: 'corrected by dispute decision', disputeId: dispute.id, actorId: req.user.id });
        }
      }
      await t.query(`UPDATE disputes SET status=$1, outcome=$2, reviewer_id=$3, resolved_at=now() WHERE id=$4`,
        [decision, outcome, req.user.id, dispute.id]);
    });
    if (error) bad(error);
    await audit(db, req, `dispute_${decision}`, { entityType: dispute.entity_type, entityId: dispute.entity_id, subjectId: tenancy.tenant_id, details: { dispute: dispute.id } });
    for (const id of await partiesOf(tenancy)) {
      await notify(db, id, `Dispute #${dispute.id} was ${decision}: ${outcome}`, `/disputes/${dispute.id}`);
    }
    res.json({ ok: true, message: `Dispute ${decision}. Both parties were notified.` });
  });

  return r;
};
