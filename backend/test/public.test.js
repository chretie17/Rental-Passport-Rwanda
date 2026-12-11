const test = require('node:test');
const assert = require('node:assert');
const { setup, login, request } = require('./helpers');

let ctx;
test.before(async () => { ctx = await setup(); });
test.after(async () => { await ctx.db.end(); });

test('public listings show homes, never people', async () => {
  const res = await request(ctx.app).get('/api/public/listings');
  assert.equal(res.status, 200);
  assert.ok(res.body.listings.length >= 5);
  const text = JSON.stringify(res.body);
  for (const name of ['Habimana', 'Mukamana', 'Uwimana', '@demo.rw', '0788']) assert.ok(!text.includes(name), `${name} leaked`);
  const filtered = await request(ctx.app).get('/api/public/listings?district=Kicukiro&bedrooms=2');
  assert.ok(filtered.body.listings.every((l) => l.district === 'Kicukiro' && l.bedrooms === 2));
});

test('only vacant units can be listed, and unlisting hides them', async () => {
  const owner = await login(ctx.app, 'owner');
  const a1 = await ctx.db.one(`SELECT u.id FROM units u JOIN properties p ON p.id=u.property_id WHERE p.name='Kacyiru Heights' AND u.label='A1'`);
  assert.equal((await owner.post(`/api/units/${a1.id}/listing`, { listed: true })).status, 400, 'occupied unit refused');
  const a2 = await ctx.db.one(`SELECT u.id FROM units u JOIN properties p ON p.id=u.property_id WHERE p.name='Kacyiru Heights' AND u.label='A2'`);
  const owner2 = await login(ctx.app, 'owner2');
  assert.equal((await owner2.post(`/api/units/${a2.id}/listing`, { listed: false })).status, 404, 'other owners cannot touch it');
  assert.equal((await owner.post(`/api/units/${a2.id}/listing`, { listed: false })).status, 200);
  assert.equal((await request(ctx.app).get(`/api/public/listings/${a2.id}`)).status, 404);
  await owner.post(`/api/units/${a2.id}/listing`, { listed: true });
  assert.equal((await request(ctx.app).get(`/api/public/listings/${a2.id}`)).status, 200);
});

test('interest notifies the landlord and can share the passport for 14 days', async () => {
  const unit = await ctx.db.one(`SELECT u.id FROM units u JOIN properties p ON p.id=u.property_id WHERE p.name='Remera Terrace' AND u.label='R2'`);
  const anon = request.agent(ctx.app);
  const { body } = await anon.get('/api/auth/me');
  assert.equal((await anon.post(`/api/public/listings/${unit.id}/interest`).set('X-CSRF-Token', body.csrfToken).send({})).status, 401);
  const grace = await login(ctx.app, 'grace');
  const res = await grace.post(`/api/public/listings/${unit.id}/interest`, { message: 'Can I visit on Saturday?', share: true });
  assert.equal(res.status, 201);
  assert.equal((await grace.post(`/api/public/listings/${unit.id}/interest`, {})).status, 400, 'only once');
  const c = await ctx.db.one(`SELECT * FROM consents WHERE subject_id=$1 AND grantee_id=$2 AND scope='tenant_history' ORDER BY id DESC LIMIT 1`, [ctx.users.grace.id, ctx.users.owner2.id]);
  assert.ok(c && new Date(c.expires_at) > new Date());
  const owner2 = await login(ctx.app, 'owner2');
  assert.equal((await owner2.get(`/api/shared/history/${ctx.users.grace.id}`)).status, 200);
  const prop = await ctx.db.one(`SELECT id FROM properties WHERE name='Remera Terrace'`);
  const detail = await owner2.get(`/api/properties/${prop.id}`);
  assert.ok(detail.body.interests.some((i) => i.tenant_name === 'Grace Ingabire' && i.passport_shared));
});

test('market statistics are aggregate and suppress small groups', async () => {
  const res = await request(ctx.app).get('/api/public/stats');
  assert.equal(res.status, 200);
  assert.ok(res.body.districts.every((d) => d.units >= res.body.minGroup && d.properties >= 2));
  assert.ok(!res.body.districts.some((d) => d.district === 'Nyarugenge'), 'one-property district hidden');
  assert.ok(res.body.market && res.body.market.onTimeRate > 0);
  assert.ok(!JSON.stringify(res.body).includes('Uwimana'));
});

test('contact form reaches administrators', async () => {
  const anon = request.agent(ctx.app);
  const { body } = await anon.get('/api/auth/me');
  const bad = await anon.post('/api/public/contact').set('X-CSRF-Token', body.csrfToken).send({ name: 'X', email: 'nope', message: 'hi' });
  assert.equal(bad.status, 400);
  const ok = await anon.post('/api/public/contact').set('X-CSRF-Token', body.csrfToken)
    .send({ name: 'Jean', email: 'jean@example.rw', topic: 'lender', message: 'We would like to pilot this with our branch.' });
  assert.equal(ok.status, 201);
  const admin = await login(ctx.app, 'admin');
  const list = await admin.get('/api/admin/messages');
  const m = list.body.messages.find((x) => x.name === 'Jean');
  assert.ok(m && !m.handled_at);
  assert.equal((await admin.post(`/api/admin/messages/${m.id}/handled`)).status, 200);
  const tenant = await login(ctx.app, 'alice');
  assert.equal((await tenant.get('/api/admin/messages')).status, 403);
});
