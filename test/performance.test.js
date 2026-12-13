const test = require('node:test');
const assert = require('node:assert');
const { classifyCharge, summarize } = require('../server/lib/performance');

const charge = { id: 1, period: '2026-03', amount_due: 100000, due_date: '2026-03-05', arrangement_due_date: null };
const pay = (id, amount, paid_date, extra = {}) => ({ id, amount, paid_date, confirmed_by: 9, evidence_verified: false, ...extra });
const AS_OF = '2026-06-01';

test('paid in full before the due date is on time', () => {
  assert.equal(classifyCharge(charge, [pay(1, 100000, '2026-03-01')], 3, AS_OF).status, 'on_time');
});

test('grace period counts as on time; one day after it is late', () => {
  assert.equal(classifyCharge(charge, [pay(1, 100000, '2026-03-08')], 3, AS_OF).status, 'on_time');
  assert.equal(classifyCharge(charge, [pay(1, 100000, '2026-03-09')], 3, AS_OF).status, 'late');
});

test('instalments: on time only when the cumulative total reaches the amount by the deadline', () => {
  const ok = classifyCharge(charge, [pay(1, 60000, '2026-03-01'), pay(2, 40000, '2026-03-07')], 3, AS_OF);
  assert.equal(ok.status, 'on_time');
  assert.equal(ok.fullyPaidOn, '2026-03-07');
  const late = classifyCharge(charge, [pay(1, 60000, '2026-03-01'), pay(2, 40000, '2026-03-20')], 3, AS_OF);
  assert.equal(late.status, 'late');
});

test('partial and unpaid after the deadline', () => {
  assert.equal(classifyCharge(charge, [pay(1, 50000, '2026-03-01')], 3, AS_OF).status, 'partial');
  assert.equal(classifyCharge(charge, [], 3, AS_OF).status, 'unpaid');
});

test('before the deadline an unpaid month is open, not counted', () => {
  const r = classifyCharge(charge, [], 3, '2026-03-06');
  assert.equal(r.status, 'open');
  assert.equal(summarize([r]).assessed, 0);
});

test('an agreed arrangement moves the deadline', () => {
  const arranged = { ...charge, arrangement_due_date: '2026-03-20' };
  assert.equal(classifyCharge(arranged, [pay(1, 100000, '2026-03-18')], 3, AS_OF).status, 'on_time_arrangement');
  assert.equal(classifyCharge(arranged, [pay(1, 100000, '2026-03-25')], 3, AS_OF).status, 'late');
});

test('disputed months are excluded from the on-time rate', () => {
  const rows = [
    classifyCharge(charge, [pay(1, 100000, '2026-03-01')], 3, AS_OF),
    classifyCharge(charge, [pay(2, 100000, '2026-03-30')], 3, AS_OF, { disputed: true }),
  ];
  const s = summarize(rows);
  assert.equal(s.disputed, 1);
  assert.equal(s.assessed, 1);
  assert.equal(s.onTimeRate, 1);
});

test('a month is verified only if every payment is confirmed or evidence-backed', () => {
  const r = classifyCharge(charge, [pay(1, 60000, '2026-03-01'), pay(2, 40000, '2026-03-02', { confirmed_by: null })], 3, AS_OF);
  assert.equal(r.verified, false);
  assert.equal(r.verifiedPaid, 60000);
});
