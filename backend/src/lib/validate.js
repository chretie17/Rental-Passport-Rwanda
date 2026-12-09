// Minimal input validation helpers.
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && String(n) === String(v).trim() ? n : null;
};
const money = (v) => {
  const n = int(String(v || '').replace(/[,\s]/g, ''));
  return n !== null && n > 0 && n < 1e12 ? n : null;
};
const email = (v) => {
  const s = str(v, 200).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
};
const oneOf = (v, list) => (list.includes(v) ? v : null);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}

module.exports = { str, int, money, email, oneOf, HttpError };
