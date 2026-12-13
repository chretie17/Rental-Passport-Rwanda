const test = require('node:test');
const assert = require('node:assert');
const { setup, login, request } = require('./helpers');
const { verifyChain } = require('../server/lib/ledger');

let ctx;
test.before(async () => { ctx = await setup(); });
test.after(async () => { await ctx.db.end(); });

test('requires sign-in and a CSRF token', async () => {
  assert.equal((await request(ctx.app).get('/api/dashboard')).status, 401);
  const agent = request.agent(ctx.app);
  await agent.get('/api/auth/me');
  const res = await agent.post('/api/auth/login').send({ email: 'alice@demo.rw', password: 'Passw0rd!' });
  assert.equal(res.status, 403, 'login without CSRF token is refused');
});

test('wrong password is refused and audited', async () => {
  const agent = request.agent(ctx.app);
  const { body } = await agent.get('/api/auth/me');
  const res = await agent.post('/api/auth/login').set('X-CSRF-Token', body.csrfToken).send({ email: 'alice@demo.rw', password: 'nope-nope' });
  assert.equal(res.status, 401);
  const row = await ctx.db.one(`SELECT count(*)::int n FROM audit_log WHERE action='login_failed'`);
  assert.ok(row.n >= 1);
});

test('one user cannot reach another user\'s records', async () => {
  const eric = await login(ctx.app, 'eric');
  const aliceTenancy = await ctx.db.one('SELECT id FROM tenancies WHERE tenant_id=$1 LIMIT 1', [ctx.users.alice.id]);
  assert.equal((await eric.get(`/api/tenancies/${aliceTenancy.id}`)).status, 404);
  const owner2 = await login(ctx.app, 'owner2');
  const heights = await ctx.db.one(`SELECT id FROM properties WHERE name='Kacyiru Heights'`);
  assert.equal((await owner2.get(`/api/properties/${heights.id}`)).status, 404);
  assert.equal((await owner2.get(`/api/reports/property/${heights.id}`)).status, 404);
  const tenant = await login(ctx.app, 'alice');
  assert.equal((await tenant.get('/api/admin/users')).status, 403);
});

test('two-party verification: the creator cannot confirm their own record', async () => {
  const owner = await login(ctx.app, 'owner');
  const heights = await ctx.db.one(`SELECT p.id, u.id AS unit_id FROM properties p JOIN units u ON u.property_id=p.id WHERE p.name='Kacyiru Heights' AND u.label='A2'`);
  const start = new Date(Date.now() - 70 * 86400000).toISOString().slice(0, 10);
  const created = await owner.post(`/api/properties/${heights.id}/tenancies`, {
    unit_id: heights.unit_id, tenant_email: 'samuel@demo.rw', start_date: start, agreed_rent: 250000, due_day: 5, grace_days: 3,
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.id;
  assert.equal((await owner.post(`/api/tenancies/${id}/confirm`)).status, 403);

  const samuel = await login(ctx.app, 'samuel');
  let detail = (await samuel.get(`/api/tenancies/${id}`)).body;
  assert.equal(detail.perf.level, 'self_reported');
  assert.equal(detail.can.confirm, true);
  assert.equal((await samuel.post(`/api/tenancies/${id}/confirm`)).status, 200);
  detail = (await samuel.get(`/api/tenancies/${id}`)).body;
  assert.equal(detail.perf.level, 'confirmed');

  // Tenant records a payment; only the landlord side may confirm it.
  const charge = detail.perf.charges[0];
  const pay = await samuel.post(`/api/tenancies/${id}/payments`, { charge_id: charge.id, amount: 250000, paid_date: charge.due_date, method: 'mobile_money', reference: 'MP123' });
  assert.equal(pay.status, 201, JSON.stringify(pay.body));
  assert.equal((await samuel.post(`/api/payments/${pay.body.id}/confirm`)).status, 403);
  assert.equal((await owner.post(`/api/payments/${pay.body.id}/confirm`)).status, 200);
  assert.equal((await owner.post(`/api/payments/${pay.body.id}/confirm`)).status, 409);

  // Overlapping tenancy on the same unit is refused.
  const overlap = await owner.post(`/api/properties/${heights.id}/tenancies`, {
    unit_id: heights.unit_id, tenant_email: 'grace@demo.rw', start_date: start, agreed_rent: 250000,
  });
  assert.equal(overlap.status, 400);
});

test('an unconfirmed identity cannot create records', async () => {
  const pending = await login(ctx.app, 'newuser');
  const res = await pending.post('/api/tenancies/claim', { unit_id: 1, start_date: '2025-01-01', agreed_rent: 100000 });
  assert.equal(res.status, 403);
});

test('consent: time-limited, logged, and stops when withdrawn or expired', async () => {
  const eric = await login(ctx.app, 'eric');
  const owner2 = await login(ctx.app, 'owner2');
  const url = `/api/shared/history/${ctx.users.eric.id}`;
  assert.equal((await owner2.get(url)).status, 403, 'no access before consent');

  const grant = await eric.post('/api/consents', { grantee_email: 'owner2@demo.rw', days: 14, purpose: 'Flat application' });
  assert.equal(grant.status, 201, JSON.stringify(grant.body));
  const view = await owner2.get(url);
  assert.equal(view.status, 200);
  assert.ok(view.body.history.tenancies.length >= 1);

  const log = (await eric.get('/api/consents')).body.accessLog;
  assert.ok(log.some((e) => e.action === 'view_history' && e.actor_id === ctx.users.owner2.id), 'the view is logged for the tenant');

  assert.equal((await eric.post(`/api/consents/${grant.body.id}/revoke`)).status, 200);
  assert.equal((await owner2.get(url)).status, 403, 'access stops on withdrawal');

  const again = await eric.post('/api/consents', { grantee_email: 'owner2@demo.rw', days: 1, purpose: 'Second look' });
  await ctx.db.query(`UPDATE consents SET expires_at = now() - interval '1 minute' WHERE id=$1`, [again.body.id]);
  assert.equal((await owner2.get(url)).status, 403, 'access stops on expiry');

  // Another tenant's consent does not open Eric's history.
  const lender = await login(ctx.app, 'lender');
  assert.equal((await lender.get(url)).status, 403);
});

test('lender summary is aggregate only and requires the owner\'s consent', async () => {
  const lender = await login(ctx.app, 'lender');
  const res = await lender.get(`/api/shared/portfolio/${ctx.users.owner.id}`);
  assert.equal(res.status, 200);
  const text = JSON.stringify(res.body);
  for (const name of ['Alice', 'Eric', 'Grace', 'Samuel', 'tenant_id']) assert.ok(!text.includes(name), `no ${name} in lender view`);
  assert.ok(res.body.totals.charged > 0);
  assert.equal((await lender.get(`/api/shared/portfolio/${ctx.users.owner2.id}`)).status, 403);
});

test('dispute: record is excluded while open, corrected as a new version, chain stays valid', async () => {
  const alice = await login(ctx.app, 'alice');
  const t = await ctx.db.one('SELECT id FROM tenancies WHERE tenant_id=$1 AND end_date IS NULL', [ctx.users.alice.id]);
  const payment = await ctx.db.one('SELECT * FROM payments WHERE tenancy_id=$1 ORDER BY paid_date LIMIT 1', [t.id]);
  const d = await alice.post(`/api/records/payment/${payment.id}/disputes`, { reason: 'The recorded date is wrong, I paid earlier.', paid_date: payment.paid_date });
  assert.equal(d.status, 201, JSON.stringify(d.body));
  assert.equal((await alice.post(`/api/records/payment/${payment.id}/disputes`, { reason: 'Second dispute on same record' })).status, 400);

  let detail = (await alice.get(`/api/tenancies/${t.id}`)).body;
  const month = detail.perf.charges.find((c) => c.id === payment.charge_id);
  assert.equal(month.status, 'disputed');

  const owner = await login(ctx.app, 'owner');
  assert.equal((await owner.post(`/api/disputes/${d.body.id}/resolve`, { decision: 'upheld', outcome: 'x' })).status, 403, 'parties cannot decide');

  const reviewer = await login(ctx.app, 'reviewer');
  const r = await reviewer.post(`/api/disputes/${d.body.id}/resolve`, { decision: 'upheld', outcome: 'MoMo statement shows 120000 paid.', amount: 120000 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const after = await ctx.db.one('SELECT * FROM payments WHERE id=$1', [payment.id]);
  assert.equal(after.amount, 120000);
  assert.equal(after.version, payment.version + 1);
  const versions = await ctx.db.many(`SELECT * FROM record_versions WHERE entity_type='payment' AND entity_id=$1 ORDER BY id`, [payment.id]);
  assert.equal(versions.at(-1).dispute_id, d.body.id);
  assert.ok(versions.length >= 2, 'original version kept');
  assert.equal((await verifyChain(ctx.db)).ok, true);
  detail = (await alice.get(`/api/tenancies/${t.id}`)).body;
  assert.notEqual(detail.perf.charges.find((c) => c.id === payment.charge_id).status, 'disputed');
});

test('ledger is append-only and tampering is detected', async () => {
  await assert.rejects(ctx.db.query(`UPDATE record_versions SET reason='edited' WHERE id=1`), /append-only/);
  await assert.rejects(ctx.db.query('DELETE FROM record_versions WHERE id=1'), /append-only/);
  await assert.rejects(ctx.db.query('DELETE FROM audit_log WHERE id=1'), /append-only/);
  // Simulate an attacker with table-owner rights bypassing the trigger.
  await ctx.db.query('ALTER TABLE record_versions DISABLE TRIGGER record_versions_append_only');
  await ctx.db.query(`UPDATE record_versions SET data_json = replace(data_json, '"amount":', '"amount":1') WHERE id = (SELECT min(id) FROM record_versions WHERE entity_type='payment')`);
  await ctx.db.query('ALTER TABLE record_versions ENABLE TRIGGER record_versions_append_only');
  const result = await verifyChain(ctx.db);
  assert.equal(result.ok, false);
  assert.ok(result.brokenAt);
});

test('evidence: only real PDF/PNG/JPEG accepted; reviewer acceptance marks the record verified', async () => {
  const grace = await login(ctx.app, 'grace');
  const t = await ctx.db.one('SELECT id FROM tenancies WHERE tenant_id=$1 AND end_date IS NULL', [ctx.users.grace.id]);
  const fake = await grace.upload(`/api/uploads/tenancy/${t.id}`, Buffer.from('<script>alert(1)</script>'), 'lease.pdf');
  assert.equal(fake.status, 400);
  const pdf = Buffer.from('%PDF-1.4\n%%EOF\n');
  const ok = await grace.upload(`/api/uploads/tenancy/${t.id}`, pdf, 'lease.pdf');
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  const eric = await login(ctx.app, 'eric');
  assert.equal((await eric.get(`/api/evidence/${ok.body.id}/file`)).status, 404, 'outsiders cannot download evidence');
  assert.equal((await grace.get(`/api/evidence/${ok.body.id}/file`)).status, 200);

  const reviewer = await login(ctx.app, 'reviewer');
  assert.equal((await reviewer.post(`/api/evidence/${ok.body.id}/review`, { decision: 'accepted' })).status, 200);
  const row = await ctx.db.one('SELECT evidence_verified FROM tenancies WHERE id=$1', [t.id]);
  assert.equal(row.evidence_verified, true);
});

test('owner report gives occupancy, income and collection figures', async () => {
  const owner = await login(ctx.app, 'owner');
  const res = await owner.get('/api/reports');
  assert.equal(res.status, 200);
  assert.equal(res.body.properties.length, 2);
  const t = res.body.totals;
  assert.ok(t.occupancyRate > 0 && t.occupancyRate <= 1);
  assert.ok(t.received > 0 && t.received <= t.charged * 1.01);
});

test('national ID is stored encrypted and shown masked', async () => {
  const row = await ctx.db.one(`SELECT national_id_enc FROM users WHERE email='alice@demo.rw'`);
  assert.match(row.national_id_enc, /^v1:/);
  const admin = await login(ctx.app, 'admin');
  const users = (await admin.get('/api/admin/users')).body.users;
  const alice = users.find((u) => u.email === 'alice@demo.rw');
  assert.match(alice.national_id_masked, /^\*{12}\d{4}$/);
  assert.equal(alice.password_hash, undefined);
});

test('admin creates staff with a one-time password that must be changed', async () => {
  const admin = await login(ctx.app, 'admin');
  const created = await admin.post('/api/admin/users', { full_name: 'New Reviewer', email: 'rev2@demo.rw', role: 'reviewer' });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const temp = created.body.tempPassword;
  assert.ok(temp);

  const agent = request.agent(ctx.app);
  const { body } = await agent.get('/api/auth/me');
  const li = await agent.post('/api/auth/login').set('X-CSRF-Token', body.csrfToken).send({ email: 'rev2@demo.rw', password: temp });
  assert.equal(li.status, 200);
  assert.equal(li.body.mustChangePassword, true);
  const token = li.body.csrfToken;
  const blocked = await agent.get('/api/review');
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.code, 'MUST_CHANGE_PASSWORD');
  const weak = await agent.post('/api/auth/password').set('X-CSRF-Token', token).send({ current_password: temp, new_password: 'short' });
  assert.equal(weak.status, 400);
  const ok = await agent.post('/api/auth/password').set('X-CSRF-Token', token).send({ current_password: temp, new_password: 'Reviewer2026x' });
  assert.equal(ok.status, 200);
  assert.equal((await agent.get('/api/review')).status, 200);
});

test('admin stats, password reset and deactivation sign the user out', async () => {
  const admin = await login(ctx.app, 'admin');
  const stats = await admin.get('/api/admin/stats');
  assert.equal(stats.status, 200);
  assert.ok(stats.body.stats.users >= 10);
  assert.equal(stats.body.volume.length, 12);

  const grace = await login(ctx.app, 'grace');
  assert.equal((await grace.get('/api/dashboard')).status, 200);
  const reset = await admin.post(`/api/admin/users/${ctx.users.grace.id}/reset-password`);
  assert.equal(reset.status, 200);
  assert.equal((await grace.get('/api/dashboard')).status, 401, 'existing session ended');

  const eric = await login(ctx.app, 'eric');
  assert.equal((await admin.post(`/api/admin/users/${ctx.users.eric.id}/active`)).status, 200);
  assert.equal((await eric.get('/api/dashboard')).status, 401);
  await assert.rejects(login(ctx.app, 'eric'), /403/);
  await admin.post(`/api/admin/users/${ctx.users.eric.id}/active`);
});

test('repeated failed logins lock the account temporarily', async () => {
  const strict = require('../server/app').createApp({ db: ctx.db, config: { ...ctx.config, loginLimit: 3 } });
  const agent = request.agent(strict);
  const { body } = await agent.get('/api/auth/me');
  const attempt = () => agent.post('/api/auth/login').set('X-CSRF-Token', body.csrfToken).send({ email: 'samuel@demo.rw', password: 'wrong-guess-1' });
  for (let i = 0; i < 3; i += 1) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});
