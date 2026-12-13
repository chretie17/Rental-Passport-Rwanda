// Fair payment-performance calculation and property / portfolio reporting.
const { addDays, periodOf, periodsBetween, monthStart, monthEnd, today } = require('./dates');

const ASSESSED = ['on_time', 'on_time_arrangement', 'late', 'partial', 'unpaid'];

const isVerified = (rec) => !!(rec.confirmed_by || rec.evidence_verified);

function verificationLevel(rec, disputed) {
  if (disputed) return 'disputed';
  if (rec.confirmed_by && rec.evidence_verified) return 'confirmed_evidence';
  if (rec.confirmed_by) return 'confirmed';
  if (rec.evidence_verified) return 'evidence';
  return 'self_reported';
}

// Create the monthly rent charges a tenancy implies, up to asOf (idempotent).
async function ensureCharges(db, tenancy, asOf = today()) {
  const last = tenancy.end_date && tenancy.end_date < asOf ? tenancy.end_date : asOf;
  if (last < tenancy.start_date) return;
  await db.query(
    `INSERT INTO rent_charges (tenancy_id, period, amount_due, due_date)
     SELECT $1, to_char(m, 'YYYY-MM'), $2, (date_trunc('month', m) + ($3::int - 1) * interval '1 day')::date
     FROM generate_series(date_trunc('month', $4::date), date_trunc('month', $5::date), interval '1 month') m
     ON CONFLICT (tenancy_id, period) DO NOTHING`,
    [tenancy.id, tenancy.agreed_rent, tenancy.due_day, tenancy.start_date, last]);
}

/**
 * Classify one monthly charge.
 *  - deadline = (agreed arrangement date, else due date) + grace days
 *  - on time: cumulative payments reach the amount due by the deadline
 *  - late: reached in full, but after the deadline
 *  - partial / unpaid: not reached in full, deadline passed
 *  - open: deadline not passed yet and not fully paid (not assessed)
 *  - disputed: an open dispute touches the charge (excluded from rates)
 */
function classifyCharge(charge, payments, graceDays, asOf, { disputed = false, tenancyVerified = false } = {}) {
  const deadline = addDays(charge.arrangement_due_date || charge.due_date, graceDays);
  const sorted = [...payments].sort((a, b) => (a.paid_date < b.paid_date ? -1 : a.paid_date > b.paid_date ? 1 : a.id - b.id));
  let paid = 0;
  let fullyPaidOn = null;
  for (const p of sorted) {
    paid += p.amount;
    if (!fullyPaidOn && paid >= charge.amount_due) fullyPaidOn = p.paid_date;
  }
  const verifiedPaid = sorted.filter(isVerified).reduce((s, p) => s + p.amount, 0);
  let status;
  if (disputed) status = 'disputed';
  else if (fullyPaidOn) {
    if (fullyPaidOn <= deadline) status = charge.arrangement_due_date ? 'on_time_arrangement' : 'on_time';
    else status = 'late';
  } else if (asOf <= deadline) status = 'open';
  else status = paid > 0 ? 'partial' : 'unpaid';
  const verified = sorted.length > 0 ? sorted.every(isVerified) : tenancyVerified;
  return { ...charge, status, deadline, paid, verifiedPaid, fullyPaidOn, verified, payments: sorted };
}

function summarize(rows) {
  const s = { on_time: 0, on_time_arrangement: 0, late: 0, partial: 0, unpaid: 0, open: 0, disputed: 0,
    assessed: 0, verifiedAssessed: 0, amountDue: 0, amountPaid: 0, onTimeRate: null };
  for (const r of rows) {
    s[r.status] += 1;
    if (ASSESSED.includes(r.status)) {
      s.assessed += 1;
      if (r.verified) s.verifiedAssessed += 1;
      s.amountDue += r.amount_due;
      s.amountPaid += Math.min(r.paid, r.amount_due);
    }
  }
  if (s.assessed) s.onTimeRate = (s.on_time + s.on_time_arrangement) / s.assessed;
  return s;
}

async function openDisputeIds(db, entityType, ids) {
  if (!ids.length) return new Set();
  const rows = await db.many(`SELECT entity_id FROM disputes WHERE entity_type=$1 AND status='open' AND entity_id = ANY($2::int[])`, [entityType, ids]);
  return new Set(rows.map((r) => r.entity_id));
}

// Full performance of one tenancy: each monthly charge classified.
async function tenancyPerformance(db, tenancy, asOf = today()) {
  await ensureCharges(db, tenancy, asOf);
  const charges = await db.many('SELECT * FROM rent_charges WHERE tenancy_id=$1 ORDER BY period', [tenancy.id]);
  const payments = await db.many('SELECT * FROM payments WHERE tenancy_id=$1 ORDER BY paid_date, id', [tenancy.id]);
  const disputedPayments = await openDisputeIds(db, 'payment', payments.map((p) => p.id));
  const tenancyDisputed = (await openDisputeIds(db, 'tenancy', [tenancy.id])).has(tenancy.id);
  const rows = charges.map((c) => {
    const ps = payments.filter((p) => p.charge_id === c.id);
    const disputed = tenancyDisputed || ps.some((p) => disputedPayments.has(p.id));
    return classifyCharge(c, ps, tenancy.grace_days, asOf, { disputed, tenancyVerified: isVerified(tenancy) });
  });
  for (const r of rows) for (const p of r.payments) {
    p.disputed = disputedPayments.has(p.id);
    p.level = verificationLevel(p, p.disputed);
  }
  return { charges: rows, summary: summarize(rows), disputed: tenancyDisputed, level: verificationLevel(tenancy, tenancyDisputed) };
}

// The tenant's "rental passport": verified facts, never a single opaque score.
async function buildTenantHistory(db, tenantId, asOf = today()) {
  const tenancies = await db.many(
    `SELECT t.*, u.label AS unit_label, u.bedrooms, p.name AS property_name, p.district, p.sector
     FROM tenancies t JOIN units u ON u.id=t.unit_id JOIN properties p ON p.id=u.property_id
     WHERE t.tenant_id=$1 ORDER BY t.start_date DESC`, [tenantId]);
  const items = [];
  const all = [];
  for (const t of tenancies) {
    const perf = await tenancyPerformance(db, t, asOf);
    items.push({ ...t, ...perf });
    if (!perf.disputed) all.push(...perf.charges);
  }
  // One cell per month (latest 12): the worst status across that month's tenancies.
  const rank = ['unpaid', 'partial', 'late', 'disputed', 'on_time_arrangement', 'on_time', 'open'];
  const byPeriod = new Map();
  for (const t of items) for (const c of t.charges) {
    const prev = byPeriod.get(c.period);
    if (!prev || rank.indexOf(c.status) < rank.indexOf(prev.status)) byPeriod.set(c.period, { period: c.period, status: c.status, due: c.amount_due, paid: c.paid, verified: c.verified, property: t.property_name });
  }
  const timeline = [...byPeriod.values()].sort((a, b) => (a.period < b.period ? -1 : 1)).slice(-12);
  return { tenancies: items, summary: summarize(all), timeline, asOf };
}

/**
 * Property performance for periods [from, to]: occupancy, potential and charged rent,
 * received income, collection and on-time rates. Disputed tenancies/payments are excluded and counted.
 */
async function propertyPerformance(db, propertyId, from, to, asOf = today()) {
  const property = await db.one('SELECT * FROM properties WHERE id=$1', [propertyId]);
  const units = await db.many('SELECT * FROM units WHERE property_id=$1 ORDER BY label', [propertyId]);
  const tenancies = await db.many(
    `SELECT t.* FROM tenancies t JOIN units u ON u.id=t.unit_id WHERE u.property_id=$1`, [propertyId]);
  const disputedTen = await openDisputeIds(db, 'tenancy', tenancies.map((t) => t.id));
  const periods = periodsBetween(from, to).filter((p) => monthStart(p) <= asOf);
  const months = periods.map((period) => ({ period, units: units.length, occupied: 0, potential: 0,
    charged: 0, received: 0, verifiedReceived: 0, rows: [] }));
  const byPeriod = Object.fromEntries(months.map((m) => [m.period, m]));

  for (const m of months) {
    m.potential = units.reduce((s, u) => s + u.monthly_rent, 0);
    const occ = new Set();
    for (const t of tenancies) {
      if (disputedTen.has(t.id)) continue;
      if (t.start_date <= monthEnd(m.period) && (!t.end_date || t.end_date >= monthStart(m.period))) occ.add(t.unit_id);
    }
    m.occupied = occ.size;
  }

  let disputedItems = disputedTen.size;
  for (const t of tenancies) {
    if (disputedTen.has(t.id)) continue;
    const perf = await tenancyPerformance(db, t, asOf);
    for (const c of perf.charges) {
      const m = byPeriod[c.period];
      if (!m) continue;
      if (c.status === 'disputed') { disputedItems += 1; continue; }
      m.charged += c.amount_due;
      m.received += c.paid;
      m.verifiedReceived += c.verifiedPaid;
      m.rows.push(c);
    }
  }
  for (const m of months) {
    m.summary = summarize(m.rows);
    m.occupancyRate = m.units ? m.occupied / m.units : null;
    m.collectionRate = m.charged ? Math.min(m.received / m.charged, 1) : null;
    delete m.rows;
  }
  return { property, units, months, totals: totalsOf(months), series: seriesOf(months), disputedItems };
}

function totalsOf(months) {
  const t = { unitMonths: 0, occupiedMonths: 0, potential: 0, charged: 0, received: 0, verifiedReceived: 0,
    on_time: 0, on_time_arrangement: 0, assessed: 0 };
  for (const m of months) {
    t.unitMonths += m.units; t.occupiedMonths += m.occupied; t.potential += m.potential;
    t.charged += m.charged; t.received += m.received; t.verifiedReceived += m.verifiedReceived;
    t.on_time += m.summary.on_time; t.on_time_arrangement += m.summary.on_time_arrangement; t.assessed += m.summary.assessed;
  }
  t.occupancyRate = t.unitMonths ? t.occupiedMonths / t.unitMonths : null;
  t.collectionRate = t.charged ? Math.min(t.received / t.charged, 1) : null;
  t.onTimeRate = t.assessed ? (t.on_time + t.on_time_arrangement) / t.assessed : null;
  t.verifiedShare = t.received ? t.verifiedReceived / t.received : null;
  return t;
}

// Month-by-month totals across several properties (for charts).
function seriesOf(months) {
  const by = new Map();
  for (const m of months) {
    const s = by.get(m.period) || { period: m.period, units: 0, occupied: 0, potential: 0, charged: 0, received: 0, verifiedReceived: 0, onTime: 0, assessed: 0 };
    s.units += m.units; s.occupied += m.occupied; s.potential += m.potential; s.charged += m.charged;
    s.received += m.received; s.verifiedReceived += m.verifiedReceived;
    s.onTime += m.summary.on_time + m.summary.on_time_arrangement; s.assessed += m.summary.assessed;
    by.set(m.period, s);
  }
  return [...by.values()].sort((a, b) => (a.period < b.period ? -1 : 1)).map((s) => ({
    ...s,
    occupancyRate: s.units ? s.occupied / s.units : null,
    collectionRate: s.charged ? Math.min(s.received / s.charged, 1) : null,
    onTimeRate: s.assessed ? s.onTime / s.assessed : null,
  }));
}

async function portfolioPerformance(db, propertyIds, from, to, asOf = today()) {
  const properties = [];
  for (const id of propertyIds) properties.push(await propertyPerformance(db, id, from, to, asOf));
  const allMonths = properties.flatMap((p) => p.months);
  return { properties, totals: totalsOf(allMonths), series: seriesOf(allMonths), disputedItems: properties.reduce((s, p) => s + p.disputedItems, 0) };
}

function defaultRange(asOf = today(), months = 12) {
  const to = periodOf(asOf);
  const [y, m] = to.split('-').map(Number);
  const fromDate = new Date(Date.UTC(y, m - months, 1));
  return { from: fromDate.toISOString().slice(0, 7), to };
}

module.exports = { classifyCharge, summarize, ensureCharges, tenancyPerformance, buildTenantHistory,
  propertyPerformance, portfolioPerformance, verificationLevel, isVerified, defaultRange, ASSESSED };
