'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { Gavel, FileText, ArrowRight, Check, X } from 'lucide-react';
import { useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Badge, Button, Card, EmptyState, Field, Form, PageHeader, PageLoading, StatusBadge } from '@/components/ui';
import VersionHistory from '@/components/VersionHistory';
import { dt, rwf } from '@/lib/format';

const TONE = { open: ['Open', 'violet'], upheld: ['Upheld', 'good'], rejected: ['Rejected', 'neutral'] };
const LABEL = { amount: 'Amount', paid_date: 'Paid date', void: 'Remove payment', agreed_rent: 'Agreed rent', start_date: 'Start date', end_date: 'End date' };
const fmt = (k, v) => (k === 'amount' || k === 'agreed_rent' ? rwf(v) : k === 'void' ? 'Yes' : dt(v));

export default function DisputePage() {
  const { id } = useParams();
  const { data, error, reload } = useData(`/disputes/${id}`);
  const [decision, setDecision] = useState('upheld');
  if (!data) return <PageLoading error={error} />;
  const { dispute: d, record: r, tenancy: t, versions, evidence, canResolve } = data;
  const proposed = typeof d.proposed === 'string' ? JSON.parse(d.proposed || '{}') : d.proposed || {};
  const [label, tone] = TONE[d.status];
  const payment = d.entity_type === 'payment';
  const current = r ? (payment ? { amount: r.amount, paid_date: r.paid_date } : { agreed_rent: r.agreed_rent, start_date: r.start_date, end_date: r.end_date }) : {};

  return (
    <>
      <PageHeader eyebrow={`Dispute #${d.id}`} title={`${payment ? 'Payment' : 'Tenancy'} at ${t.property_name}`}
        description={`Unit ${t.unit_label} · Tenant ${t.tenant_name} · raised by ${d.raised_by_name} on ${dt(d.created_at)}`}
        actions={<><Badge tone={tone} dot>{label}</Badge><Button size="sm" variant="secondary" href={`/tenancies/${t.id}`}>Open tenancy<ArrowRight className="size-4" /></Button></>} />
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="The claim">
            <p className="text-sm whitespace-pre-line text-slate-700">{d.reason}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Current record</p>
                {r ? <dl className="mt-2 space-y-1 text-sm">{Object.entries(current).map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-slate-500">{LABEL[k]}</dt><dd className="font-medium">{v ? fmt(k, v) : '—'}</dd></div>)}</dl>
                  : <p className="mt-2 text-sm text-slate-500">This record was removed.</p>}
              </div>
              <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4">
                <p className="text-xs font-semibold tracking-wide text-violet-700 uppercase">Proposed correction</p>
                {Object.keys(proposed).length ? <dl className="mt-2 space-y-1 text-sm">{Object.entries(proposed).map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-slate-500">{LABEL[k]}</dt><dd className="font-medium">{fmt(k, v)}</dd></div>)}</dl>
                  : <p className="mt-2 text-sm text-slate-500">No specific values proposed.</p>}
              </div>
            </div>
            {d.status !== 'open' && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
                <p className="font-semibold">Decision by {d.reviewer_name} on {dt(d.resolved_at)}</p>
                <p className="mt-1 text-slate-700">{d.outcome}</p>
              </div>
            )}
          </Card>

          {canResolve && (
            <Card title="Reviewer decision" description="Upholding applies the correction as a new version linked to this dispute. Both parties are notified.">
              <Form reset={false} submitLabel="Record decision" submitIcon={Gavel} onSubmit={async (v) => { const res = await api(`/disputes/${d.id}/resolve`, { method: 'POST', body: v }); await reload(); return res; }}>
                <div className="mb-4 grid grid-cols-2 gap-3">
                  {[['upheld', 'Uphold', Check, 'Apply a correction'], ['rejected', 'Reject', X, 'Keep the record as it is']].map(([val, l, Icon, sub]) => (
                    <label key={val} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${decision === val ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20' : 'border-slate-200 hover:border-slate-300'}`}>
                      <input type="radio" name="decision" value={val} checked={decision === val} onChange={() => setDecision(val)} className="sr-only" />
                      <Icon className="size-5 text-brand-700" /><span><span className="block font-semibold">{l}</span><span className="text-xs text-slate-500">{sub}</span></span>
                    </label>
                  ))}
                </div>
                {decision === 'upheld' && (
                  <div className="mb-4 grid gap-4 sm:grid-cols-3">
                    {payment ? <>
                      <Field label="Corrected amount"><input type="number" name="amount" min="1" defaultValue={proposed.amount || r?.amount} className="input" /></Field>
                      <Field label="Corrected paid date"><input type="date" name="paid_date" defaultValue={proposed.paid_date || r?.paid_date} className="input" /></Field>
                      <Field label="Remove payment"><select name="void" defaultValue={proposed.void ? 'yes' : 'no'} className="input"><option value="no">No</option><option value="yes">Yes, remove it</option></select></Field>
                    </> : <>
                      <Field label="Agreed rent"><input type="number" name="agreed_rent" min="1" defaultValue={proposed.agreed_rent || r?.agreed_rent} className="input" /></Field>
                      <Field label="Start date"><input type="date" name="start_date" defaultValue={proposed.start_date || r?.start_date} className="input" /></Field>
                      <Field label="End date"><input type="date" name="end_date" defaultValue={proposed.end_date || r?.end_date || ''} className="input" /></Field>
                    </>}
                  </div>
                )}
                <Field label="Outcome explanation" hint="Shared with both parties."><textarea name="outcome" required minLength={5} rows={3} className="input" /></Field>
              </Form>
            </Card>
          )}
          <Card title="Version history" description="Every change is a new, hash-chained version."><VersionHistory versions={versions} /></Card>
        </div>
        <Card title="Evidence on this record">
          {evidence.length ? (
            <ul className="space-y-3">{evidence.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-lg bg-slate-100 text-slate-500"><FileText className="size-4" /></span>
                <div className="min-w-0 flex-1"><a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:text-brand-700">{e.original_name}</a><p className="truncate text-xs text-slate-500">{e.description || dt(e.created_at)}</p></div>
                <Badge tone={e.status === 'accepted' ? 'good' : e.status === 'rejected' ? 'bad' : 'warn'}>{e.status}</Badge>
              </li>
            ))}</ul>
          ) : <EmptyState icon={FileText} title="No evidence uploaded" />}
        </Card>
      </div>
    </>
  );
}
