'use client';
import { useState } from 'react';
import { STATUS, LEVEL, pct, rwf } from '@/lib/format';

export function Badge({ map, value }) {
  const [label, cls] = map[value] || [value, 'muted'];
  return <span className={`badge ${cls}`}>{label}</span>;
}
export const StatusBadge = ({ status }) => <Badge map={STATUS} value={status} />;
export const LevelBadge = ({ level }) => <Badge map={LEVEL} value={level} />;

export function Card({ title, children, className = '' }) {
  return <section className={`card ${className}`}>{title && <h2>{title}</h2>}{children}</section>;
}

export function Stat({ n, label, hint }) {
  return <div className="stat"><span className="n">{n}</span><span>{label}</span>{hint && <small>{hint}</small>}</div>;
}

export function Summary({ s }) {
  return (
    <div className="stats">
      <Stat n={pct(s.onTimeRate)} label="on-time rate" hint={`${s.on_time + s.on_time_arrangement} of ${s.assessed} assessed months`} />
      <Stat n={s.late} label="late" />
      <Stat n={s.partial} label="partial" />
      <Stat n={s.unpaid} label="unpaid" />
      <Stat n={`${s.verifiedAssessed}/${s.assessed}`} label="months verified" hint="confirmed by both parties or by evidence" />
      <Stat n={s.disputed} label="disputed" hint="excluded from rates" />
    </div>
  );
}

export function PortfolioStats({ t }) {
  return (
    <div className="stats">
      <Stat n={pct(t.occupancyRate)} label="occupancy" hint={`${t.occupiedMonths} of ${t.unitMonths} unit-months`} />
      <Stat n={rwf(t.potential)} label="potential rent" hint="all units let at listed rent" />
      <Stat n={rwf(t.charged)} label="rent charged" />
      <Stat n={rwf(t.received)} label="received" />
      <Stat n={pct(t.collectionRate)} label="collection rate" />
      <Stat n={pct(t.onTimeRate)} label="on-time rate" />
      <Stat n={pct(t.verifiedShare)} label="of income verified" />
    </div>
  );
}

export function Loading({ error }) {
  return error ? <div className="flash error">{error}</div> : <p className="muted">Loading…</p>;
}

/**
 * Form that collects its fields, calls onSubmit(values, formElement) and shows the result.
 * onSubmit may return { message } for a success notice.
 */
export function Form({ onSubmit, children, className = 'form', confirm, reset = true }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  async function handle(e) {
    e.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const el = e.currentTarget;
    const values = Object.fromEntries(new FormData(el));
    setBusy(true);
    setMsg(null);
    try {
      const r = await onSubmit(values, el);
      if (r !== false) setMsg({ type: 'success', text: (r && r.message) || 'Saved.' });
      if (reset) el.reset();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={handle} className={className}>
      <fieldset disabled={busy}>{children}</fieldset>
      {msg && <div className={`flash ${msg.type}`}>{msg.text}</div>}
    </form>
  );
}
