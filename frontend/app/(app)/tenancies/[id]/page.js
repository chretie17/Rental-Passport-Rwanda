'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CheckCircle2, Wallet, Upload, Scale, CalendarX2, CalendarClock, ShieldCheck, Percent, FileText, AlertTriangle, MapPin, User,
} from 'lucide-react';
import { useAction, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Badge, Button, Card, EmptyState, Field, Form, LevelBadge, Modal, PageHeader, PageLoading, StatCard, StatusBadge, Table } from '@/components/ui';
import VersionHistory from '@/components/VersionHistory';
import { METHOD, dt, monthLabel, pct, rwf } from '@/lib/format';

export default function TenancyPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, error, reload } = useData(`/tenancies/${id}`);
  const action = useAction();
  const [modal, setModal] = useState(null); // 'pay' | 'evidence' | 'dispute' | 'end' | {arrange: charge}
  if (!data) return <PageLoading error={error} />;
  const { tenancy: t, perf, can, side } = data;
  const s = perf.summary;
  const payments = perf.charges.flatMap((c) => c.payments.map((p) => ({ ...p, period: c.period })));
  const close = () => setModal(null);
  const submit = (fn) => async (v, el) => { const r = await fn(v, el); close(); await reload(); return r; };

  const payable = perf.charges.filter((c) => c.status !== 'disputed');
  return (
    <>
      <PageHeader eyebrow={`Tenancy #${t.id} · viewing as ${side}`} title={`${t.property_name} · ${t.unit_label}`}
        description={<span className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="inline-flex items-center gap-1"><User className="size-3.5" />{t.tenant_name}</span><span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{t.district}</span><span>{dt(t.start_date)} – {t.end_date ? dt(t.end_date) : 'present'}</span><span>{rwf(t.agreed_rent)}/month, due day {t.due_day} + {t.grace_days} grace days</span></span>}
        actions={<>
          {can.confirm && <Button icon={CheckCircle2} onClick={async () => { if (await action(() => api(`/tenancies/${t.id}/confirm`, { method: 'POST' }), { confirm: { title: 'Confirm this tenancy?', message: 'Confirm only if the property, dates and rent are correct. Your confirmation is recorded permanently.', confirmLabel: 'Confirm tenancy' } })) reload(); }}>Confirm tenancy</Button>}
          {can.record && <Button variant="secondary" icon={Wallet} onClick={() => setModal('pay')}>Record payment</Button>}
          {can.upload && <Button variant="secondary" icon={Upload} onClick={() => setModal('evidence')}>Upload evidence</Button>}
          {can.dispute && <Button variant="danger-outline" icon={Scale} onClick={() => setModal('dispute')}>Dispute</Button>}
          {can.end && <Button variant="ghost" icon={CalendarX2} onClick={() => setModal('end')}>End tenancy</Button>}
        </>} />

      {perf.disputed && <div className="mb-6 flex gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900"><AlertTriangle className="size-5 shrink-0" />This tenancy is disputed. It is excluded from all performance figures until a reviewer decides.</div>}
      {can.confirm && <div className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle className="size-5 shrink-0" />The other party entered this tenancy. Please confirm it if it is correct, or raise a dispute.</div>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Verification" value={<LevelBadge level={perf.level} />} icon={ShieldCheck} />
        <StatCard label="On-time rate" value={pct(s.onTimeRate)} hint={`${s.on_time + s.on_time_arrangement} of ${s.assessed} months`} icon={Percent} tone="blue" />
        <StatCard label="Paid / due" value={rwf(s.amountPaid)} hint={`of ${rwf(s.amountDue)} assessed`} icon={Wallet} tone="gold" />
        <StatCard label="Months verified" value={`${s.verifiedAssessed}/${s.assessed}`} hint={`${s.disputed} disputed`} icon={CheckCircle2} tone="violet" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Month by month" description="Each month's rent, what was paid, and how it is verified." flush>
          <Table>
            <thead><tr><th>Month</th><th>Deadline</th><th className="num">Rent</th><th>Payments</th><th>Status</th></tr></thead>
            <tbody>{[...perf.charges].reverse().map((c) => (
              <tr key={c.id}>
                <td className="font-medium whitespace-nowrap">{monthLabel(c.period, true)}</td>
                <td className="text-xs whitespace-nowrap text-slate-600">{dt(c.deadline)}
                  {c.arrangement_due_date && <p className="text-brand-700">Arranged: {c.arrangement_note}</p>}
                  {can.arrange && ['open', 'late', 'partial', 'unpaid'].includes(c.status) && <button className="mt-1 block text-brand-600 hover:underline" onClick={() => setModal({ arrange: c })}>Set arrangement</button>}
                </td>
                <td className="num">{rwf(c.amount_due)}</td>
                <td>
                  {!c.payments.length && <span className="text-xs text-slate-400">No payments</span>}
                  <ul className="space-y-1.5">{c.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium tabular-nums">{rwf(p.amount)}</span>
                      <span className="text-slate-500">{dt(p.paid_date)} · {METHOD[p.method]}{p.reference ? ` · ${p.reference}` : ''}</span>
                      <LevelBadge level={p.level} />
                      {p.canConfirm && <button className="rounded-md bg-brand-600 px-2 py-0.5 font-semibold text-white hover:bg-brand-700"
                        onClick={async () => { if (await action(() => api(`/payments/${p.id}/confirm`, { method: 'POST' }), { confirm: { title: `Confirm payment of ${rwf(p.amount)}?`, message: `Paid on ${dt(p.paid_date)} for ${monthLabel(c.period, true)}.`, confirmLabel: 'Confirm payment' } })) reload(); }}>Confirm</button>}
                    </li>
                  ))}</ul>
                </td>
                <td><StatusBadge status={c.status} /></td>
              </tr>
            ))}</tbody>
          </Table>
        </Card>

        <div className="space-y-6">
          <Card title="Evidence" actions={can.upload && <Button size="sm" variant="ghost" icon={Upload} onClick={() => setModal('evidence')}>Upload</Button>}>
            {data.evidence.length ? (
              <ul className="space-y-3">{data.evidence.map((e) => (
                <li key={e.id} className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><FileText className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium text-brand-700 hover:underline">{e.original_name}</a>
                    <p className="text-xs text-slate-500">{e.entity_type} #{e.entity_id} · {e.uploader} · {dt(e.created_at)}</p>
                  </div>
                  <Badge tone={e.status === 'accepted' ? 'good' : e.status === 'rejected' ? 'bad' : 'warn'}>{e.status}</Badge>
                </li>
              ))}</ul>
            ) : <p className="text-sm text-slate-500">No evidence uploaded yet.</p>}
          </Card>
          <Card title="Disputes">
            {data.disputes.length ? (
              <ul className="space-y-3">{data.disputes.map((d) => (
                <li key={d.id}><Link href={`/disputes/${d.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-brand-200">
                  <span className="text-sm"><span className="font-medium">#{d.id}</span> on {d.entity_type} #{d.entity_id}<span className="block text-xs text-slate-500">by {d.raised_by_name}</span></span>
                  <Badge tone={d.status === 'open' ? 'violet' : d.status === 'upheld' ? 'good' : 'neutral'}>{d.status}</Badge>
                </Link></li>
              ))}</ul>
            ) : <p className="text-sm text-slate-500">No disputes.</p>}
          </Card>
          <Card title="Version history" description="Append-only and hash-chained."><VersionHistory versions={data.versions} /></Card>
        </div>
      </div>

      <Modal open={modal === 'pay'} onClose={close} title="Record a payment" description="It stays self-reported until the other party confirms it.">
        <Form submitLabel="Record payment" submitIcon={Wallet} onSubmit={submit((v) => api(`/tenancies/${t.id}/payments`, { method: 'POST', body: v }))}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Rent month" className="sm:col-span-2"><select name="charge_id" className="input" required defaultValue={(payable.find((c) => c.amount_due > c.paid) || payable[payable.length - 1])?.id}>
              {payable.map((c) => <option key={c.id} value={c.id}>{monthLabel(c.period, true)} — {rwf(Math.max(c.amount_due - c.paid, 0))} outstanding</option>)}
            </select></Field>
            <Field label="Amount (RWF)"><input type="number" name="amount" min="1" className="input" required /></Field>
            <Field label="Date paid"><input type="date" name="paid_date" max={data.today} className="input" required /></Field>
            <Field label="Method"><select name="method" className="input">{data.methods.map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}</select></Field>
            <Field label="Reference" hint="Mobile-money or bank reference"><input name="reference" maxLength={80} className="input" /></Field>
          </div>
        </Form>
      </Modal>

      <Modal open={modal === 'evidence'} onClose={close} title="Upload evidence" description="A signed lease, receipt or mobile-money statement. PDF, PNG or JPEG up to 4 MB. A reviewer checks it.">
        <Form submitLabel="Upload" submitIcon={Upload} onSubmit={submit(async (v, el) => {
          const fd = new FormData(el);
          const [type, eid] = String(v.target).split(':');
          fd.delete('target');
          return api(`/uploads/${type}/${eid}`, { method: 'POST', form: fd });
        })}>
          <div className="space-y-4">
            <Field label="Evidence for"><select name="target" className="input">
              <option value={`tenancy:${t.id}`}>The tenancy itself (lease)</option>
              {payments.map((p) => <option key={p.id} value={`payment:${p.id}`}>Payment {rwf(p.amount)} on {dt(p.paid_date)} ({monthLabel(p.period, true)})</option>)}
            </select></Field>
            <Field label="File"><input type="file" name="file" accept="application/pdf,image/png,image/jpeg" required className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700 hover:file:bg-brand-100" /></Field>
            <Field label="Description"><input name="description" maxLength={300} className="input" placeholder="e.g. MoMo statement for March" /></Field>
          </div>
        </Form>
      </Modal>

      <Modal wide open={modal === 'dispute'} onClose={close} title="Raise a dispute" description="A reviewer decides. Meanwhile the record is excluded from figures; any correction is saved as a new version and the original is kept.">
        <Form submitLabel="Raise dispute" submitIcon={Scale} submitVariant="danger" onSubmit={async (v) => {
          const [type, eid] = String(v.target).split(':');
          const r = await api(`/records/${type}/${eid}/disputes`, { method: 'POST', body: { ...v, void: v.void === 'yes' } });
          router.push(`/disputes/${r.id}`);
          return r;
        }}>
          <div className="space-y-4">
            <Field label="Which record"><select name="target" className="input">
              <option value={`tenancy:${t.id}`}>The tenancy (dates or rent)</option>
              {payments.filter((p) => p.canDispute).map((p) => <option key={p.id} value={`payment:${p.id}`}>Payment {rwf(p.amount)} on {dt(p.paid_date)} ({monthLabel(p.period, true)})</option>)}
            </select></Field>
            <Field label="What is wrong"><textarea name="reason" required minLength={10} maxLength={1000} rows={3} className="input" /></Field>
            <p className="text-sm font-medium text-slate-700">Proposed correction <span className="font-normal text-slate-400">(optional)</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Correct payment amount"><input type="number" name="amount" min="1" className="input" /></Field>
              <Field label="Correct payment date"><input type="date" name="paid_date" className="input" /></Field>
              <Field label="Correct monthly rent"><input type="number" name="agreed_rent" min="1" className="input" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Correct start"><input type="date" name="start_date" className="input" /></Field>
                <Field label="Correct end"><input type="date" name="end_date" className="input" /></Field>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name="void" value="yes" className="size-4 rounded border-slate-300" />This payment never happened</label>
          </div>
        </Form>
      </Modal>

      <Modal open={modal === 'end'} onClose={close} title="End tenancy" description="Record the date the tenant moved out. Months after it are removed if unpaid.">
        <Form submitLabel="Record end date" submitIcon={CalendarX2} onSubmit={submit((v) => api(`/tenancies/${t.id}/end`, { method: 'POST', body: v }))}>
          <Field label="End date"><input type="date" name="end_date" min={t.start_date} required className="input" /></Field>
        </Form>
      </Modal>

      <Modal open={!!modal?.arrange} onClose={close} title="Payment arrangement" description={modal?.arrange ? `Agree a later due date for ${monthLabel(modal.arrange.period, true)}. The tenant is notified.` : ''}>
        {modal?.arrange && (
          <Form submitLabel="Save arrangement" submitIcon={CalendarClock} onSubmit={submit((v) => api(`/charges/${modal.arrange.id}/arrangement`, { method: 'POST', body: v }))}>
            <div className="space-y-4">
              <Field label="New due date"><input type="date" name="arrangement_due_date" min={modal.arrange.due_date} required className="input" /></Field>
              <Field label="What was agreed"><input name="arrangement_note" required maxLength={300} className="input" placeholder="e.g. Paid in two parts after school fees" /></Field>
            </div>
          </Form>
        )}
      </Modal>
    </>
  );
}

