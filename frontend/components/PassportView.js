'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, MapPin, CheckCircle2, Clock, AlertTriangle, ShieldCheck, Scale } from 'lucide-react';
import { Card, LevelBadge, StatusBadge, Table, cx } from './ui';
import { Ring, StatusTimeline } from './charts';
import { dt, monthLabel, pct, rwf } from '@/lib/format';

function Facts({ s }) {
  const items = [
    [CheckCircle2, 'text-emerald-600', `${s.on_time + s.on_time_arrangement}`, 'on time'],
    [Clock, 'text-amber-600', `${s.late + s.partial}`, 'late or partial'],
    [AlertTriangle, 'text-rose-600', `${s.unpaid}`, 'unpaid'],
    [ShieldCheck, 'text-brand-600', `${s.verifiedAssessed}/${s.assessed}`, 'verified'],
    [Scale, 'text-violet-600', `${s.disputed}`, 'disputed (excluded)'],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {items.map(([Icon, c, v, l]) => (
        <div key={l} className="rounded-xl bg-slate-50 p-3"><Icon className={cx('size-4', c)} /><p className="mt-2 text-lg font-semibold tabular-nums">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
      ))}
    </div>
  );
}

function TenancyCard({ t, link }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-base font-semibold">{t.property_name} · {t.unit_label}</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="size-3.5" />{t.district}{t.sector ? `, ${t.sector}` : ''}</p>
          <p className="mt-2 text-sm text-slate-600">{dt(t.start_date)} – {t.end_date ? dt(t.end_date) : 'present'} · {rwf(t.agreed_rent)}/month · due day {t.due_day} + {t.grace_days} grace days</p>
        </div>
        <div className="flex items-center gap-3">
          <LevelBadge level={t.level} />
          <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-700 tabular-nums">{pct(t.summary.onTimeRate, 0)} on time</span>
        </div>
      </div>
      <div className="mt-5"><Facts s={t.summary} /></div>
      <div className="mt-4 flex items-center justify-between">
        <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
          <ChevronDown className={cx('size-4 transition', open && 'rotate-180')} />Month by month ({t.charges.length})
        </button>
        {link && <Link href={`/tenancies/${t.id}`} className="text-sm font-medium text-slate-500 hover:text-slate-800">Open tenancy →</Link>}
      </div>
      {open && (
        <Table className="mt-3 rounded-xl border border-slate-100">
          <thead><tr><th>Month</th><th>Due</th><th className="num">Rent</th><th className="num">Paid</th><th>Status</th><th>Verified</th></tr></thead>
          <tbody>{[...t.charges].reverse().map((c) => (
            <tr key={c.id}><td className="font-medium">{monthLabel(c.period, true)}</td>
              <td className="text-slate-600">{dt(c.arrangement_due_date || c.due_date)}{c.arrangement_due_date && <span className="text-xs text-slate-400"> (arranged)</span>}</td>
              <td className="num">{rwf(c.amount_due)}</td><td className="num">{rwf(c.paid)}</td>
              <td><StatusBadge status={c.status} /></td><td>{c.verified ? <ShieldCheck className="size-4 text-emerald-600" /> : <span className="text-slate-300">—</span>}</td></tr>
          ))}</tbody>
        </Table>
      )}
    </Card>
  );
}

// The rental passport: verified facts per tenancy, never a single opaque score.
export default function PassportView({ history, link }) {
  const s = history.summary;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Overall record" description={`Calculated ${dt(history.asOf)}`}>
          <div className="flex items-center gap-6">
            <Ring value={s.onTimeRate} label="on time" size={128} />
            <div className="text-sm text-slate-600">
              <p><span className="font-semibold text-slate-900">{s.assessed}</span> assessed months</p>
              <p className="mt-1"><span className="font-semibold text-slate-900">{history.tenancies.length}</span> tenancies</p>
              <p className="mt-1"><span className="font-semibold text-slate-900">{s.verifiedAssessed}</span> months verified</p>
            </div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-slate-500">A month is on time when the full rent was received by the due date plus grace days, or by an agreed arrangement date. Months not yet due are not counted; disputed months are excluded until a reviewer decides.</p>
        </Card>
        <Card className="lg:col-span-2" title="Last 12 months"><StatusTimeline items={history.timeline} /></Card>
      </div>
      <Card title="All months"><Facts s={s} /></Card>
      {history.tenancies.map((t) => <TenancyCard key={t.id} t={t} link={link} />)}
    </div>
  );
}
