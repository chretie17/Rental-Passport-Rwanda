export const rwf = (n) => (n === null || n === undefined ? '—' : `RWF ${Math.round(n).toLocaleString('en-US')}`);
export const pct = (x) => (x === null || x === undefined ? '—' : `${(x * 100).toFixed(1)}%`);
export const dt = (d) => {
  if (!d) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  return new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
};

export const ROLE = {
  tenant: 'Tenant', owner: 'Property owner', manager: 'Property manager', lender: 'Bank / MFI officer',
  reviewer: 'Verification reviewer', admin: 'Administrator',
};
export const METHOD = { mobile_money: 'Mobile money', bank_transfer: 'Bank transfer', cash: 'Cash', other: 'Other' };

export const STATUS = {
  on_time: ['On time', 'good'],
  on_time_arrangement: ['On time (arrangement)', 'good'],
  late: ['Late', 'warn'],
  partial: ['Partial', 'warn'],
  unpaid: ['Unpaid', 'bad'],
  open: ['Not yet due', 'muted'],
  disputed: ['Disputed – excluded', 'dispute'],
};
export const LEVEL = {
  confirmed_evidence: ['Confirmed by both parties + evidence', 'good'],
  confirmed: ['Confirmed by both parties', 'good'],
  evidence: ['Evidence reviewed', 'good'],
  self_reported: ['Self-reported (unverified)', 'muted'],
  disputed: ['Disputed', 'dispute'],
};

export function levelOf(rec, disputed) {
  if (disputed) return 'disputed';
  if (rec.confirmed_by && rec.evidence_verified) return 'confirmed_evidence';
  if (rec.confirmed_by) return 'confirmed';
  if (rec.evidence_verified) return 'evidence';
  return 'self_reported';
}
