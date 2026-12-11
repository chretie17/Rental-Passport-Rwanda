const express = require('express');
const { requireRole, requireConfirmed, bad } = require('../middleware');
const { canManageProperty } = require('../lib/access');
const { audit, notify } = require('../lib/audit');
const { portfolioPerformance, defaultRange } = require('../lib/performance');
const { str, int, money, email, oneOf, HttpError } = require('../lib/validate');

// Smallest group shown in public statistics, so no single landlord or tenant can be singled out.
const MIN_GROUP = 3;
const STATS_TTL_MS = 5 * 60 * 1000;

const VACANT = `NOT EXISTS (SELECT 1 FROM tenancies t WHERE t.unit_id=u.id
  AND t.start_date <= current_date AND (t.end_date IS NULL OR t.end_date >= current_date))`;

// What the public sees of a listing: the home, never the people.
const LISTING_FIELDS = `u.id, u.label, u.bedrooms, u.monthly_rent, u.listing_note, u.listed_at,
  p.id AS property_id, p.name AS property_name, p.district, p.sector,
  (SELECT count(*)::int FROM tenancies t JOIN units x ON x.id=t.unit_id
     WHERE x.property_id=p.id AND t.confirmed_by IS NOT NULL) AS confirmed_tenancies`;

module.exports = ({ db }) => {
  const r = express.Router();
  let statsCache = null;

  r.get('/public/listings', async (req, res) => {
    const where = [`u.listed`, VACANT, `o.active`];
    const params = [];
    const district = str(req.query.district, 40);
    const bedrooms = int(req.query.bedrooms);
    const maxRent = money(req.query.max_rent);
    if (district) { params.push(district); where.push(`p.district = $${params.length}`); }
    if (bedrooms !== null && bedrooms >= 0) { params.push(bedrooms); where.push(bedrooms >= 3 ? `u.bedrooms >= $${params.length}` : `u.bedrooms = $${params.length}`); }
    if (maxRent) { params.push(maxRent); where.push(`u.monthly_rent <= $${params.length}`); }
    const listings = await db.many(
      `SELECT ${LISTING_FIELDS} FROM units u JOIN properties p ON p.id=u.property_id JOIN users o ON o.id=p.owner_id
       WHERE ${where.join(' AND ')} ORDER BY u.listed_at DESC NULLS LAST, u.id DESC LIMIT 60`, params);
    const districts = (await db.many(
      `SELECT DISTINCT p.district FROM units u JOIN properties p ON p.id=u.property_id JOIN users o ON o.id=p.owner_id
       WHERE u.listed AND ${VACANT} AND o.active ORDER BY 1`)).map((x) => x.district);
    res.json({ listings, districts });
  });

  r.get('/public/listings/:id', async (req, res) => {
    const listing = await db.one(
      `SELECT ${LISTING_FIELDS}, p.address FROM units u JOIN properties p ON p.id=u.property_id JOIN users o ON o.id=p.owner_id
       WHERE u.id=$1 AND u.listed AND ${VACANT} AND o.active`, [int(req.params.id)]);
    if (!listing) throw new HttpError(404, 'This home is no longer listed.');
    const interested = req.user ? !!(await db.one('SELECT 1 FROM listing_interests WHERE unit_id=$1 AND tenant_id=$2', [listing.id, req.user.id])) : false;
    res.json({ listing, interested });
  });

  // A tenant tells the landlord they are interested, and can share their passport in the same step.
  r.post('/public/listings/:id/interest', requireRole('tenant'), requireConfirmed, async (req, res) => {
    const unit = await db.one(
      `SELECT u.id, u.label, p.id AS property_id, p.name AS property_name, p.owner_id, o.identity_status AS owner_status
       FROM units u JOIN properties p ON p.id=u.property_id JOIN users o ON o.id=p.owner_id
       WHERE u.id=$1 AND u.listed AND ${VACANT} AND o.active`, [int(req.params.id)]);
    if (!unit) throw new HttpError(404, 'This home is no longer listed.');
    if (await db.one('SELECT 1 FROM listing_interests WHERE unit_id=$1 AND tenant_id=$2', [unit.id, req.user.id])) bad('You have already told this landlord you are interested.');
    const message = str(req.body.message, 500) || null;
    const share = req.body.share === true || req.body.share === 'yes';
    let consentId = null;
    if (share && unit.owner_status === 'confirmed') {
      const c = await db.one(
        `INSERT INTO consents (subject_id, grantee_id, scope, purpose, expires_at)
         VALUES ($1,$2,'tenant_history',$3, now() + interval '14 days') RETURNING id`,
        [req.user.id, unit.owner_id, `Interest in ${unit.property_name} ${unit.label}`]);
      consentId = c.id;
      await audit(db, req, 'consent_grant', { entityType: 'consent', entityId: c.id, subjectId: req.user.id, details: { grantee: unit.owner_id, days: 14, listing: unit.id } });
    }
    await db.query('INSERT INTO listing_interests (unit_id, tenant_id, message, consent_id) VALUES ($1,$2,$3,$4)', [unit.id, req.user.id, message, consentId]);
    await audit(db, req, 'listing_interest', { entityType: 'unit', entityId: unit.id, subjectId: req.user.id });
    const managers = (await db.many('SELECT manager_id FROM property_managers WHERE property_id=$1', [unit.property_id])).map((m) => m.manager_id);
    for (const id of [unit.owner_id, ...managers]) {
      await notify(db, id, `${req.user.full_name} is interested in ${unit.property_name} ${unit.label}${consentId ? ' and shared their rental passport with you' : ''}.`, `/properties/${unit.property_id}`);
    }
    res.status(201).json({ ok: true, message: consentId ? 'The landlord has been told, and can see your passport for 14 days.' : 'The landlord has been told you are interested.' });
  });

  // Owners and managers publish or withdraw a vacant unit.
  r.post('/units/:id/listing', requireRole('owner', 'manager'), requireConfirmed, async (req, res) => {
    const unit = await db.one(`SELECT u.*, ${VACANT} AS vacant FROM units u WHERE u.id=$1`, [int(req.params.id)]);
    if (!unit || !(await canManageProperty(db, req.user, unit.property_id))) throw new HttpError(404, 'Unit not found.');
    const listed = req.body.listed === true || req.body.listed === 'yes';
    if (listed && !unit.vacant) bad('Only vacant units can be listed.');
    const note = str(req.body.listing_note, 400) || null;
    await db.query(
      `UPDATE units SET listed=$1, listing_note=COALESCE($2, listing_note), listed_at=CASE WHEN $1 AND NOT listed THEN now() ELSE listed_at END WHERE id=$3`,
      [listed, note, unit.id]);
    await audit(db, req, listed ? 'unit_list' : 'unit_unlist', { entityType: 'unit', entityId: unit.id });
    res.json({ ok: true, message: listed ? `${unit.label} is now on the public Homes page.` : `${unit.label} was taken off the Homes page.` });
  });

  // Market figures for everyone: aggregates only, small groups suppressed.
  r.get('/public/stats', async (req, res) => {
    if (statsCache && Date.now() - statsCache.at < STATS_TTL_MS) return res.json(statsCache.data);
    const occupied = `EXISTS (SELECT 1 FROM tenancies t WHERE t.unit_id=u.id AND t.start_date <= current_date AND (t.end_date IS NULL OR t.end_date >= current_date))`;
    const districts = (await db.many(
      `SELECT p.district, count(*)::int AS units, count(DISTINCT p.id)::int AS properties,
         round(avg(u.monthly_rent))::bigint AS avg_rent,
         avg(CASE WHEN ${occupied} THEN 1 ELSE 0 END)::float AS occupancy
       FROM units u JOIN properties p ON p.id=u.property_id GROUP BY p.district ORDER BY units DESC`))
      .filter((d) => d.units >= MIN_GROUP && d.properties >= 2);
    const byBedrooms = (await db.many(
      `SELECT LEAST(u.bedrooms, 3) AS bedrooms, count(*)::int AS units, round(avg(u.monthly_rent))::bigint AS avg_rent,
         min(u.monthly_rent)::bigint AS min_rent, max(u.monthly_rent)::bigint AS max_rent
       FROM units u GROUP BY 1 ORDER BY 1`)).filter((b) => b.units >= MIN_GROUP);
    const counts = await db.one(
      `SELECT (SELECT count(*)::int FROM properties) AS properties, (SELECT count(*)::int FROM units) AS units,
         (SELECT count(*)::int FROM tenancies WHERE confirmed_by IS NOT NULL) AS confirmed_tenancies,
         (SELECT count(*)::int FROM users WHERE role='tenant' AND active) AS tenants,
         (SELECT count(*)::int FROM units u WHERE u.listed AND ${VACANT}) AS listed`);
    const range = defaultRange();
    const ids = (await db.many('SELECT id FROM properties')).map((x) => x.id);
    const perf = ids.length >= 2 ? await portfolioPerformance(db, ids, range.from, range.to) : null;
    const data = {
      range, counts, districts, byBedrooms,
      market: perf ? { onTimeRate: perf.totals.onTimeRate, collectionRate: perf.totals.collectionRate, occupancyRate: perf.totals.occupancyRate, verifiedShare: perf.totals.verifiedShare } : null,
      series: perf ? perf.series.map((m) => ({ period: m.period, onTimeRate: m.onTimeRate, occupancyRate: m.occupancyRate })) : [],
      minGroup: MIN_GROUP,
    };
    statsCache = { at: Date.now(), data };
    res.json(data);
  });

  // Public contact form. Light rate limit per address.
  r.post('/public/contact', async (req, res) => {
    const name = str(req.body.name, 120);
    const mail = email(req.body.email);
    const topic = oneOf(req.body.topic, ['tenant', 'landlord', 'lender', 'partnership', 'other']) || 'other';
    const message = str(req.body.message, 2000);
    if (!name || !mail || message.length < 10) bad('Please give your name, a valid email and a message of at least 10 characters.');
    const recent = await db.one(`SELECT count(*)::int AS n FROM contact_messages WHERE ip=$1 AND created_at > now() - interval '1 hour'`, [req.ip]);
    if (recent.n >= 5) throw new HttpError(429, 'Thanks, we have your messages. Please try again a little later.');
    await db.query('INSERT INTO contact_messages (name, email, topic, message, ip) VALUES ($1,$2,$3,$4,$5)', [name, mail, topic, message, req.ip]);
    for (const a of await db.many(`SELECT id FROM users WHERE role='admin' AND active`)) await notify(db, a.id, `New message from ${name} (${topic}).`, '/admin/messages');
    res.status(201).json({ ok: true, message: 'Thank you. We usually reply within two working days.' });
  });

  return r;
};
