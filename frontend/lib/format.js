export const rwf = (n) => (n === null || n === undefined ? '—' : `RWF ${Math.round(n).toLocaleString('en-US')}`);
export const compact = (n) => {
  if (n === null || n === undefined) return '—';
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (Math.abs(n) >= 1e4) return `${Math.round(n / 1e3)}K`;
  return Math.round(n).toLocaleString('en-US');
};
export const pct = (x, d = 1) => (x === null || x === undefined ? '—' : `${(x * 100).toFixed(d)}%`);
export const dt = (d) => {
  if (!d) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
export const monthLabel = (p, long) => {
  const [y, m] = p.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', long ? { month: 'long', year: 'numeric' } : { month: 'short' });
};
export const ago = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return dt(d);
};
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const ROLE = {
  tenant: 'Tenant', owner: 'Property owner', manager: 'Property manager', lender: 'Bank / MFI officer',
  reviewer: 'Verification reviewer', admin: 'Administrator',
};
export const METHOD = { mobile_money: 'Mobile money', bank_transfer: 'Bank transfer', cash: 'Cash', other: 'Other' };

// [label, tone]
export const STATUS = {
  on_time: ['On time', 'good'],
  on_time_arrangement: ['On time (arranged)', 'good'],
  late: ['Late', 'warn'],
  partial: ['Partial', 'warn'],
  unpaid: ['Unpaid', 'bad'],
  open: ['Not yet due', 'neutral'],
  disputed: ['Disputed', 'violet'],
};
export const LEVEL = {
  confirmed_evidence: ['Confirmed + evidence', 'good'],
  confirmed: ['Confirmed by both parties', 'good'],
  evidence: ['Evidence reviewed', 'good'],
  self_reported: ['Self-reported', 'neutral'],
  disputed: ['Disputed', 'violet'],
};

export function levelOf(rec, disputed) {
  if (disputed) return 'disputed';
  if (rec.confirmed_by && rec.evidence_verified) return 'confirmed_evidence';
  if (rec.confirmed_by) return 'confirmed';
  if (rec.evidence_verified) return 'evidence';
  return 'self_reported';
}
