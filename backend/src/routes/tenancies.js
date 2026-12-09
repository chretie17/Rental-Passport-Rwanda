const express = require('express');
const { requireLogin, requireRole, requireConfirmed, bad } = require('../middleware');
const { canManageProperty, landlordSideIds, getTenancy, tenancySide, creatorSide, openDispute } = require('../lib/access');
const { appendVersion, historyOf } = require('../lib/ledger');
const { audit, notify } = require('../lib/audit');
const { ensureCharges, tenancyPerformance } = require('../lib/performance');
const { str, int, money, email, oneOf, HttpError } = require('../lib/validate');
const { isDate, today, periodOf } = require('../lib/dates');

const METHODS = ['mobile_money', 'bank_transfer', 'cash', 'other'];

async function snapshot(t, table, id) {
  return t.one(`SELECT * FROM ${table} WHERE id=$1`, [id]);
}

async function notifyOtherSide(db, tenancy, actorSide, message, link) {
  const ids = actorSide === 'tenant' ? await landlordSideIds(db, tenancy.property_id) : [tenancy.tenant_id];
  for (const id of ids) await notify(db, id, message, link);
}

module.exports = ({ db }) => {
  const r = express.Router();

  async function loadTenancyFor(req, allowed = ['tenant', 'landlord', 'staff']) {
    const id = int(req.params.id);
    const tenancy = id ? await getTenancy(db, id) : null;
    const side = await tenancySide(db, req.user, tenancy);
    if (!tenancy || !side || !allowed.includes(side)) throw new HttpError(404, 'Tenancy not found.');
    return { tenancy, side };
  }

  // Validates and creates a tenancy. Returns { error } or { id }.
  async function createTenancy(req, { unitId, tenantId, body }) {
    const start = body.start_date;
    const end = body.end_date || null;
    const rent = money(body.agreed_rent);
    const dueDay = int(body.due_day ?? 5);
    const grace = int(body.grace_days ?? 3);
    if (!isDate(start) || (end && (!isDate(end) || end < start))) return { error: 'Enter a valid start date, and an end date on or after it.' };
    if (start > today()) return { error: 'The start date cannot be in the future.' };
    if (!rent) return { error: 'Agreed monthly rent must be a positive amount.' };
    if (dueDay === null || grace === null || dueDay < 1 || dueDay > 28 || grace < 0 || grace > 30) return { error: 'Due day must be 1-28 and grace 0-30 days.' };
    const unit = await db.one('SELECT * FROM units WHERE id=$1', [unitId]);
    if (!unit) return { error: 'Unit not found.' };
    if ((await landlordSideIds(db, unit.property_id)).includes(tenantId)) return { error: 'An owner or manager of the property cannot be its tenant.' };
    const overlap = await db.one(
      `SELECT 1 FROM tenancies WHERE unit_id=$1 AND start_date <= COALESCE($3::date, 'infinity'::date)
         AND COALESCE(end_date, 'infinity'::date) >= $2::date`, [unitId, start, end]);
    if (overlap) return { error: 'This unit already has a tenancy during those dates.' };

    const id = await db.tx(async (t) => {
      const row = await t.one(
        `INSERT INTO tenancies (unit_id, tenant_id, start_date, end_date, agreed_rent, due_day, grace_days, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [unitId, tenantId, start, end, rent, dueDay, grace, req.user.id]);
      await appendVersion(t, { entityType: 'tenancy', entityId: row.id, version: 1, data: row, reason: 'created', actorId: req.user.id });
      await ensureCharges(t, row);
      return row.id;
    });
    await audit(db, req, 'tenancy_create', { entityType: 'tenancy', entityId: id, subjectId: tenantId });
    return { id };
  }

  r.get('/tenancies', requireLogin, async (req, res) => {
    const u = req.user;
    let where = 'FALSE';
    if (u.role === 'tenant') where = 't.tenant_id = $1';
    else if (u.role === 'owner' || u.role === 'manager') {
      where = `(p.owner_id = $1 OR EXISTS (SELECT 1 FROM property_managers m WHERE m.property_id=p.id AND m.manager_id=$1))`;
    } else if (u.role === 'reviewer' || u.role === 'admin') where = '$1::int IS NOT NULL';
    const tenancies = await db.many(
      `SELECT t.*, u.label AS unit_label, p.name AS property_name, p.district, tu.full_name AS tenant_name,
         EXISTS (SELECT 1 FROM disputes d WHERE d.entity_type='tenancy' AND d.entity_id=t.id AND d.status='open') AS disputed
       FROM tenancies t JOIN units u ON u.id=t.unit_id JOIN properties p ON p.id=u.property_id JOIN users tu ON tu.id=t.tenant_id
       WHERE ${where} ORDER BY t.start_date DESC LIMIT 500`, [u.id]);
    res.json({ tenancies });
  });

  // Landlord side records a tenancy for a unit.
  r.post('/properties/:id/tenancies', requireRole('owner', 'manager'), requireConfirmed, async (req, res) => {
    const propertyId = int(req.params.id);
    if (!propertyId || !(await canManageProperty(db, req.user, propertyId))) throw new HttpError(404, 'Property not found.');
    const unit = await db.one('SELECT * FROM units WHERE id=$1 AND property_id=$2', [int(req.body.unit_id), propertyId]);
    const mail = email(req.body.tenant_email);
    const tenant = mail ? await db.one(`SELECT id, full_name FROM users WHERE email=$1 AND role='tenant' AND active`, [mail]) : null;
    if (!unit || !tenant) bad('Choose a unit and give the email of a registered tenant account.');
    const result = await createTenancy(req, { unitId: unit.id, tenantId: tenant.id, body: req.body });
    if (result.error) bad(result.error);
    await notify(db, tenant.id, 'A landlord recorded a tenancy for you. Please confirm it or raise a dispute.', `/tenancies/${result.id}`);
    res.status(201).json({ id: result.id, message: 'Tenancy recorded. It stays self-reported until the tenant confirms it.' });
  });

  // Tenant adds a past or current tenancy; the landlord side must confirm, or evidence must be reviewed.
  r.get('/units', requireRole('tenant'), async (req, res) => {
    const units = await db.many(
      `SELECT u.id, u.label, p.name AS property_name, p.district, p.sector FROM units u JOIN properties p ON p.id=u.property_id
       ORDER BY p.district, p.name, u.label`);
    res.json({ units });
  });

  r.post('/tenancies/claim', requireRole('tenant'), requireConfirmed, async (req, res) => {
    const unitId = int(req.body.unit_id);
    if (!unitId) bad('Choose a unit.');
    const result = await createTenancy(req, { unitId, tenantId: req.user.id, body: req.body });
    if (result.error) bad(result.error);
    const tenancy = await getTenancy(db, result.id);
    await notifyOtherSide(db, tenancy, 'tenant', `${req.user.full_name} added a tenancy at ${tenancy.property_name} (${tenancy.unit_label}). Please confirm or dispute it.`, `/tenancies/${result.id}`);
    res.status(201).json({ id: result.id, message: 'Tenancy added as self-reported. Ask your landlord to confirm it, or upload your lease as evidence.' });
  });

  r.get('/tenancies/:id', requireLogin, async (req, res) => {
    const { tenancy, side } = await loadTenancyFor(req);
    const perf = await tenancyPerformance(db, tenancy);
    const evidence = await db.many(
      `SELECT e.id, e.entity_type, e.entity_id, e.original_name, e.mime, e.size_bytes, e.description, e.status, e.created_at, u.full_name AS uploader FROM evidence e JOIN users u ON u.id=e.uploaded_by
       WHERE (e.entity_type='tenancy' AND e.entity_id=$1)
          OR (e.entity_type='payment' AND e.entity_id IN (SELECT id FROM payments WHERE tenancy_id=$1)) ORDER BY e.id`, [tenancy.id]);
    const disputes = await db.many(
      `SELECT d.*, u.full_name AS raised_by_name FROM disputes d JOIN users u ON u.id=d.raised_by
       WHERE (d.entity_type='tenancy' AND d.entity_id=$1)
          OR (d.entity_type='payment' AND d.entity_id IN (SELECT id FROM payments WHERE tenancy_id=$1)) ORDER BY d.id DESC`, [tenancy.id]);
    const versions = await historyOf(db, 'tenancy', tenancy.id);
    const party = ['tenant', 'landlord'].includes(side);
    const canConfirmTenancy = party && !tenancy.confirmed_by && creatorSide(tenancy, tenancy) !== side && !perf.disputed;
    // Flag, per payment, whether this user is the party allowed to confirm it.
    for (const c of perf.charges) for (const p of c.payments) {
      p.canConfirm = party && !p.confirmed_by && !p.disputed && creatorSide(tenancy, p) !== side;
      p.canDispute = party && !p.disputed;
    }
    res.json({
      tenancy, side, perf, evidence, disputes, versions, methods: METHODS, today: today(),
      can: { confirm: canConfirmTenancy, record: party && !perf.disputed, dispute: party && !perf.disputed,
        end: side === 'landlord' && !tenancy.end_date, arrange: side === 'landlord', upload: party },
    });
  });

  r.post('/tenancies/:id/confirm', requireLogin, requireConfirmed, async (req, res) => {
    const { tenancy, side } = await loadTenancyFor(req, ['tenant', 'landlord']);
    if (creatorSide(tenancy, tenancy) === side) throw new HttpError(403, 'A record must be confirmed by the other party, not the one who entered it.');
    if (tenancy.confirmed_by) throw new HttpError(409, 'This tenancy is already confirmed.');
    if (await openDispute(db, 'tenancy', tenancy.id)) throw new HttpError(409, 'A disputed record cannot be confirmed until the dispute is resolved.');
    await db.tx(async (t) => {
      await t.query('UPDATE tenancies SET confirmed_by=$1, confirmed_at=now(), version=version+1 WHERE id=$2', [req.user.id, tenancy.id]);
      const row = await snapshot(t, 'tenancies', tenancy.id);
      await appendVersion(t, { entityType: 'tenancy', entityId: tenancy.id, version: row.version, data: row, reason: `confirmed by ${side}`, actorId: req.user.id });
    });
    await audit(db, req, 'tenancy_confirm', { entityType: 'tenancy', entityId: tenancy.id, subjectId: tenancy.tenant_id });
    await notifyOtherSide(db, tenancy, side, `Tenancy at ${tenancy.property_name} (${tenancy.unit_label}) was confirmed.`, `/tenancies/${tenancy.id}`);
    res.json({ ok: true, message: 'Tenancy confirmed.' });
  });

  r.post('/tenancies/:id/end', requireRole('owner', 'manager'), requireConfirmed, async (req, res) => {
    const { tenancy } = await loadTenancyFor(req, ['landlord']);
    const end = req.body.end_date;
    if (!isDate(end) || end < tenancy.start_date) throw new HttpError(400, 'Enter an end date on or after the start date.');
    if (tenancy.end_date) throw new HttpError(409, 'This tenancy already has an end date. Raise a dispute to correct it.');
    await db.tx(async (t) => {
      await t.query('UPDATE tenancies SET end_date=$1, version=version+1 WHERE id=$2', [end, tenancy.id]);
      // Remove charges after the end month that have no payments.
      await t.query(`DELETE FROM rent_charges c WHERE c.tenancy_id=$1 AND c.period > $2
                     AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.charge_id=c.id)`, [tenancy.id, periodOf(end)]);
      const row = await snapshot(t, 'tenancies', tenancy.id);
      await appendVersion(t, { entityType: 'tenancy', entityId: tenancy.id, version: row.version, data: row, reason: 'tenancy ended', actorId: req.user.id });
    });
    await audit(db, req, 'tenancy_end', { entityType: 'tenancy', entityId: tenancy.id, subjectId: tenancy.tenant_id });
    await notify(db, tenancy.tenant_id, `Your tenancy at ${tenancy.property_name} was recorded as ending on ${end}.`, `/tenancies/${tenancy.id}`);
    res.json({ ok: true, message: 'End date recorded.' });
  });

  // Either party records a payment against a monthly charge.
  r.post('/tenancies/:id/payments', requireLogin, requireConfirmed, async (req, res) => {
    const { tenancy, side } = await loadTenancyFor(req, ['tenant', 'landlord']);
    const charge = await db.one('SELECT * FROM rent_charges WHERE id=$1 AND tenancy_id=$2', [int(req.body.charge_id), tenancy.id]);
    const amount = money(req.body.amount);
    const paidDate = req.body.paid_date;
    const method = oneOf(req.body.method, METHODS);
    if (!charge || !amount || !isDate(paidDate) || paidDate > today() || !method) {
      bad('Choose the rent month, a positive amount, a payment date that is not in the future, and a method.');
    }
    if (await openDispute(db, 'tenancy', tenancy.id)) throw new HttpError(409, 'Payments cannot be added while the tenancy is disputed.');
    const id = await db.tx(async (t) => {
      const row = await t.one(
        `INSERT INTO payments (tenancy_id, charge_id, amount, paid_date, method, reference, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [tenancy.id, charge.id, amount, paidDate, method, str(req.body.reference, 80) || null, req.user.id]);
      await appendVersion(t, { entityType: 'payment', entityId: row.id, version: 1, data: row, reason: `recorded by ${side}`, actorId: req.user.id });
      return row.id;
    });
    await audit(db, req, 'payment_create', { entityType: 'payment', entityId: id, subjectId: tenancy.tenant_id });
    await notifyOtherSide(db, tenancy, side, `A payment of RWF ${amount.toLocaleString('en-US')} for ${charge.period} was recorded. Please confirm or dispute it.`, `/tenancies/${tenancy.id}`);
    res.status(201).json({ id, message: 'Payment recorded. It stays self-reported until the other party confirms it.' });
  });

  r.post('/payments/:pid/confirm', requireLogin, requireConfirmed, async (req, res) => {
    const payment = await db.one('SELECT * FROM payments WHERE id=$1', [int(req.params.pid)]);
    const tenancy = payment ? await getTenancy(db, payment.tenancy_id) : null;
    const side = await tenancySide(db, req.user, tenancy);
    if (!payment || !['tenant', 'landlord'].includes(side)) throw new HttpError(404, 'Payment not found.');
    if (creatorSide(tenancy, payment) === side) throw new HttpError(403, 'A record must be confirmed by the other party, not the one who entered it.');
    if (payment.confirmed_by) throw new HttpError(409, 'This payment is already confirmed.');
    if (await openDispute(db, 'payment', payment.id)) throw new HttpError(409, 'A disputed record cannot be confirmed until the dispute is resolved.');
    await db.tx(async (t) => {
      await t.query('UPDATE payments SET confirmed_by=$1, confirmed_at=now(), version=version+1 WHERE id=$2', [req.user.id, payment.id]);
      const row = await snapshot(t, 'payments', payment.id);
      await appendVersion(t, { entityType: 'payment', entityId: payment.id, version: row.version, data: row, reason: `confirmed by ${side}`, actorId: req.user.id });
    });
    await audit(db, req, 'payment_confirm', { entityType: 'payment', entityId: payment.id, subjectId: tenancy.tenant_id });
    res.json({ ok: true, message: 'Payment confirmed.' });
  });

  // Landlord side records an agreed payment arrangement (new due date) for a month.
  r.post('/charges/:cid/arrangement', requireRole('owner', 'manager'), requireConfirmed, async (req, res) => {
    const charge = await db.one('SELECT * FROM rent_charges WHERE id=$1', [int(req.params.cid)]);
    const tenancy = charge ? await getTenancy(db, charge.tenancy_id) : null;
    if (!charge || (await tenancySide(db, req.user, tenancy)) !== 'landlord') throw new HttpError(404, 'Charge not found.');
    const date = req.body.arrangement_due_date;
    const note = str(req.body.arrangement_note, 300);
    if (!isDate(date) || date < charge.due_date || !note) bad('An arrangement needs a new due date on or after the original one and a short note.');
    await db.tx(async (t) => {
      await t.query('UPDATE rent_charges SET arrangement_due_date=$1, arrangement_note=$2 WHERE id=$3', [date, note, charge.id]);
      const row = await snapshot(t, 'rent_charges', charge.id);
      const n = (await t.one(`SELECT count(*)::int n FROM record_versions WHERE entity_type='charge' AND entity_id=$1`, [charge.id])).n;
      await appendVersion(t, { entityType: 'charge', entityId: charge.id, version: n + 1, data: row, reason: 'payment arrangement agreed', actorId: req.user.id });
    });
    await audit(db, req, 'arrangement_set', { entityType: 'charge', entityId: charge.id, subjectId: tenancy.tenant_id });
    await notify(db, tenancy.tenant_id, `A payment arrangement was recorded for ${charge.period}: new due date ${date}.`, `/tenancies/${tenancy.id}`);
    res.json({ ok: true, message: 'Arrangement recorded.' });
  });

  return r;
};
