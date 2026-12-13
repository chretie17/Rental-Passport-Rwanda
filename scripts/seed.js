// Loads SIMULATED demo data. Wipes all existing data first.
const bcrypt = require('bcryptjs');
const { loadConfig } = require('../server/config');
const { createDb } = require('../server/db');
const { encrypt, randomToken } = require('../server/lib/security');
const { appendVersion } = require('../server/lib/ledger');
const { ensureCharges } = require('../server/lib/performance');
const { addDays, today, periodOf, addMonths } = require('../server/lib/dates');

const PASSWORD = 'Passw0rd!';

async function seed(db, config) {
  await db.query(`TRUNCATE "session", contact_messages, listing_interests, notifications, audit_log, record_versions, disputes, consents, evidence, payments, rent_charges,
    tenancies, units, property_managers, properties, users RESTART IDENTITY CASCADE`);
  const hash = await bcrypt.hash(PASSWORD, 10);
  const users = {};
  const mk = async (key, full_name, role, extra = {}) => {
    const row = await db.one(
      `INSERT INTO users (full_name, email, phone, national_id_enc, role, institution, identity_status, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [full_name, `${key}@demo.rw`, `0788${String(Object.keys(users).length).padStart(6, '0')}`,
        encrypt(`11990800${String(10000000 + Object.keys(users).length * 7919).slice(-8)}`, config.dataKey),
        role, extra.institution || null, extra.status || 'confirmed', hash]);
    users[key] = row;
    return row;
  };
  await mk('admin', 'Platform Administrator', 'admin');
  await mk('reviewer', 'Diane Uwase (Reviewer)', 'reviewer');
  await mk('owner', 'Jean Bosco Habimana', 'owner');
  await mk('owner2', 'Claudine Mukamana', 'owner');
  await mk('manager', 'Patrick Niyonzima', 'manager');
  await mk('alice', 'Alice Uwimana', 'tenant');
  await mk('eric', 'Eric Mugisha', 'tenant');
  await mk('grace', 'Grace Ingabire', 'tenant');
  await mk('samuel', 'Samuel Nshuti', 'tenant');
  await mk('lender', 'Olivier Kamanzi', 'lender', { institution: 'Demo Microfinance Ltd' });
  await mk('newuser', 'Pending Applicant', 'tenant', { status: 'pending' });

  const property = async (owner, name, district, sector, units) => {
    const p = await db.one('INSERT INTO properties (owner_id, name, district, sector, address) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [owner.id, name, district, sector, `KG ${Math.floor(Math.random() * 500)} St (simulated)`]);
    p.units = {};
    for (const [label, bedrooms, rent] of units) {
      p.units[label] = await db.one('INSERT INTO units (property_id, label, bedrooms, monthly_rent) VALUES ($1,$2,$3,$4) RETURNING *',
        [p.id, label, bedrooms, rent]);
    }
    return p;
  };
  const heights = await property(users.owner, 'Kacyiru Heights', 'Gasabo', 'Kacyiru',
    [['A1', 2, 250000], ['A2', 2, 250000], ['A3', 3, 350000], ['B1', 1, 150000]]);
  const gardens = await property(users.owner, 'Kicukiro Gardens', 'Kicukiro', 'Niboye',
    [['G1', 1, 120000], ['G2', 2, 180000], ['G3', 2, 180000]]);
  const court = await property(users.owner2, 'Nyamirambo Court', 'Nyarugenge', 'Nyamirambo',
    [['C1', 1, 100000], ['C2', 2, 160000]]);
  await db.query('INSERT INTO property_managers (property_id, manager_id) VALUES ($1,$2)', [gardens.id, users.manager.id]);
  // Newer buildings, mostly vacant, so the public Homes and Market pages have something to show.
  const terrace = await property(users.owner2, 'Remera Terrace', 'Gasabo', 'Remera',
    [['R1', 1, 130000], ['R2', 2, 210000], ['R3', 3, 320000]]);
  const gikondo = await property(users.owner2, 'Gikondo Place', 'Kicukiro', 'Gikondo',
    [['K1', 2, 170000], ['K2', 1, 110000], ['K3', 0, 85000]]);

  const now = today();
  const monthsAgo = (n, day = 1) => `${addMonths(periodOf(now), -n)}-${String(day).padStart(2, '0')}`;

  // pattern(i) -> 'on_time' | 'late' | 'partial' | 'unpaid' | 'arrangement'
  const tenancy = async ({ unit, tenant, start, end = null, rent, createdBy, confirm = true, pattern, payer = 'landlord', confirmRate = 0.85 }) => {
    const landlord = createdBy;
    const t = await db.tx(async (tx) => {
      const row = await tx.one(
        `INSERT INTO tenancies (unit_id, tenant_id, start_date, end_date, agreed_rent, due_day, grace_days, created_by, confirmed_by, confirmed_at)
         VALUES ($1,$2,$3,$4,$5,5,3,$6,$7,$8) RETURNING *`,
        [unit.id, tenant.id, start, end, rent, landlord.id, confirm ? tenant.id : null, confirm ? new Date() : null]);
      await appendVersion(tx, { entityType: 'tenancy', entityId: row.id, version: 1, data: row, reason: 'created', actorId: landlord.id });
      await ensureCharges(tx, row, now);
      return row;
    });
    const charges = await db.many('SELECT * FROM rent_charges WHERE tenancy_id=$1 ORDER BY period', [t.id]);
    let i = 0;
    for (const c of charges) {
      const kind = pattern(i++, c);
      const deadline = addDays(c.due_date, 3);
      if (deadline > now && kind !== 'on_time') continue; // current month still open
      const pays = [];
      if (kind === 'on_time') pays.push([rent, addDays(c.due_date, -2)]);
      if (kind === 'late') pays.push([rent, addDays(c.due_date, 12)]);
      if (kind === 'partial') pays.push([Math.round(rent * 0.5), addDays(c.due_date, 1)]);
      if (kind === 'split') { pays.push([Math.round(rent * 0.6), addDays(c.due_date, -1)]); pays.push([rent - Math.round(rent * 0.6), addDays(c.due_date, 2)]); }
      if (kind === 'arrangement') {
        await db.query('UPDATE rent_charges SET arrangement_due_date=$1, arrangement_note=$2 WHERE id=$3',
          [addDays(c.due_date, 15), 'Agreed extension (school fees month)', c.id]);
        pays.push([rent, addDays(c.due_date, 14)]);
      }
      for (const [amount, date] of pays) {
        if (date > now) continue;
        const creator = payer === 'tenant' ? tenant : landlord;
        const confirmer = payer === 'tenant' ? landlord : tenant;
        const confirmed = Math.random() < confirmRate;
        await db.tx(async (tx) => {
          const p = await tx.one(
            `INSERT INTO payments (tenancy_id, charge_id, amount, paid_date, method, reference, created_by, confirmed_by, confirmed_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
            [t.id, c.id, amount, date, Math.random() < 0.7 ? 'mobile_money' : 'bank_transfer',
              `MP${randomToken(4).toUpperCase()}`, creator.id, confirmed ? confirmer.id : null, confirmed ? new Date() : null]);
          await appendVersion(tx, { entityType: 'payment', entityId: p.id, version: 1, data: p, reason: 'recorded (seed)', actorId: creator.id });
        });
      }
    }
    return t;
  };

  // Alice: excellent history across two landlords.
  await tenancy({ unit: court.units.C1, tenant: users.alice, start: monthsAgo(30), end: monthsAgo(19, 28), rent: 95000, createdBy: users.owner2,
    pattern: (i) => (i === 4 ? 'late' : 'on_time') });
  await tenancy({ unit: heights.units.A1, tenant: users.alice, start: monthsAgo(18), rent: 240000, createdBy: users.owner,
    pattern: (i) => (i === 7 ? 'arrangement' : i === 11 ? 'split' : 'on_time') });
  // Eric: mixed record, with a disputed payment.
  const ericT = await tenancy({ unit: heights.units.A3, tenant: users.eric, start: monthsAgo(14), rent: 350000, createdBy: users.owner,
    pattern: (i) => ([2, 5, 9].includes(i) ? 'late' : i === 6 ? 'partial' : i === 10 ? 'unpaid' : 'on_time'), confirmRate: 0.7 });
  // Grace: tenant-entered payments at Kicukiro Gardens (manager confirms).
  await tenancy({ unit: gardens.units.G2, tenant: users.grace, start: monthsAgo(10), rent: 180000, createdBy: users.manager,
    payer: 'tenant', pattern: (i) => (i === 3 ? 'late' : 'on_time'), confirmRate: 0.6 });
  // Samuel: tenancy recorded by the owner, not yet confirmed by Samuel.
  await tenancy({ unit: gardens.units.G1, tenant: users.samuel, start: monthsAgo(3), rent: 120000, createdBy: users.owner,
    confirm: false, pattern: () => 'on_time', confirmRate: 0 });
  // Older tenancy at B1 (ended) and a current one.
  await tenancy({ unit: heights.units.B1, tenant: users.grace, start: monthsAgo(24), end: monthsAgo(11, 28), rent: 140000, createdBy: users.owner,
    pattern: (i) => (i % 5 === 0 ? 'late' : 'on_time') });

  // An open dispute on one of Eric's payments.
  const ericPay = await db.one('SELECT * FROM payments WHERE tenancy_id=$1 ORDER BY paid_date DESC LIMIT 1', [ericT.id]);
  if (ericPay) {
    await db.query(`INSERT INTO disputes (entity_type, entity_id, raised_by, reason, proposed) VALUES ('payment',$1,$2,$3,$4)`,
      [ericPay.id, users.eric.id, 'I paid the full amount by mobile money; the recorded amount is wrong. I have the MoMo SMS.',
        JSON.stringify({ amount: ericPay.amount + 50000 })]);
  }

  // Pending evidence: a tiny simulated lease PDF uploaded by Samuel.
  const samT = await db.one('SELECT id FROM tenancies WHERE tenant_id=$1', [users.samuel.id]);
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await db.query(`INSERT INTO evidence (entity_type, entity_id, content, original_name, mime, size_bytes, description, uploaded_by)
    VALUES ('tenancy',$1,$2,'lease-simulated.pdf','application/pdf',$3,'Signed lease (simulated)',$4)`, [samT.id, pdf, pdf.length, users.samuel.id]);

  // Consents: Alice shares her history with owner2 (prospective landlord); owner shares portfolio with the lender.
  await db.query(`INSERT INTO consents (subject_id, grantee_id, scope, purpose, expires_at) VALUES ($1,$2,'tenant_history',$3, now() + interval '14 days')`,
    [users.alice.id, users.owner2.id, 'Application for a flat at Nyamirambo Court']);
  await db.query(`INSERT INTO consents (subject_id, grantee_id, scope, purpose, expires_at) VALUES ($1,$2,'portfolio_summary',$3, now() + interval '30 days')`,
    [users.owner.id, users.lender.id, 'Loan application for renovation of Kacyiru Heights']);

  // Publish some vacant units on the public Homes page.
  const listings = [
    [heights.units.A2, 'Second floor, balcony facing the city. Water tank and secure parking. Ten minutes walk to Kacyiru bus stop.', 3],
    [heights.units.B1, 'Compact one-bedroom, ideal for a single professional. Prepaid electricity meter.', 9],
    [terrace.units.R1, 'Quiet ground-floor flat near Remera market. Small garden shared with one neighbour.', 1],
    [terrace.units.R2, 'Bright two-bedroom, tiled throughout, fitted kitchen. Close to Kigali Arena and the main road.', 5],
    [terrace.units.R3, 'Family home on the top floor with a large living room and two bathrooms. Space for a car.', 12],
    [gikondo.units.K1, 'Two bedrooms with built-in wardrobes. A short moto ride to the city centre.', 2],
    [gikondo.units.K3, 'Studio for students or young workers. Water included in the rent.', 6],
  ];
  for (const [unit, note, daysAgo] of listings) {
    await db.query(`UPDATE units SET listed=TRUE, listing_note=$1, listed_at=now() - make_interval(days => $2) WHERE id=$3`, [note, daysAgo, unit.id]);
  }
  await db.query(`INSERT INTO contact_messages (name, email, topic, message, created_at) VALUES
    ('Aline K.', 'aline@example.rw', 'landlord', 'I own six flats in Kimironko. Can my manager record payments for me, or do I need to do it myself?', now() - interval '2 days'),
    ('Mutesi B.', 'mutesi@example.rw', 'tenant', 'My landlord moved abroad. Can I still add my old tenancy if she confirms it later?', now() - interval '5 hours')`);

  return users;
}

module.exports = { seed, PASSWORD };

if (require.main === module) {
  (async () => {
    const config = loadConfig();
    const db = createDb(config.databaseUrl);
    await db.migrate();
    await seed(db, config);
    console.log('Simulated demo data loaded. All accounts use the password:', PASSWORD);
    console.log('Accounts: admin, reviewer, owner, owner2, manager, alice, eric, grace, samuel, lender, newuser  (@demo.rw)');
    await db.end();
  })().catch((e) => { console.error(e); process.exit(1); });
}
