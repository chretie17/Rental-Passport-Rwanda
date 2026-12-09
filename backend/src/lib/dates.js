const pad = (n) => String(n).padStart(2, '0');

const today = () => new Date().toISOString().slice(0, 10);

function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

const periodOf = (date) => date.slice(0, 7);

function addMonths(period, n) {
  const [y, m] = period.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}`;
}

function periodsBetween(from, to) {
  const out = [];
  for (let p = from; p <= to && out.length < 240; p = addMonths(p, 1)) out.push(p);
  return out;
}

const monthStart = (period) => `${period}-01`;
function monthEnd(period) {
  return addDays(monthStart(addMonths(period, 1)), -1);
}

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isPeriod = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

module.exports = { today, addDays, periodOf, addMonths, periodsBetween, monthStart, monthEnd, isDate, isPeriod };
