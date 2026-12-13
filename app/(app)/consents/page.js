'use client';
import { useState } from 'react';
import { Share2, ShieldOff, Eye, Clock, Landmark, Plus, History } from 'lucide-react';
import { useAction, useAuth, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Avatar, Badge, Button, Card, EmptyState, Field, Form, Modal, PageHeader, PageLoading, Table } from '@/components/ui';
import { ago, dt, ROLE } from '@/lib/format';

const ACTION = {
  view_history: ['Viewed your rental history', 'brand'], view_portfolio: ['Viewed your portfolio summary', 'brand'],
  view_history_denied: ['Attempted access (denied)', 'bad'], view_portfolio_denied: ['Attempted access (denied)', 'bad'],
};

export default function Consents() {
  const { user } = useAuth();
  const { data, error, reload } = useData('/consents');
  const action = useAction();
  const [open, setOpen] = useState(false);
  if (!data) return <PageLoading error={error} />;
  const tenant = user.role === 'tenant';
  const active = data.consents.filter((c) => c.active);
  const past = data.consents.filter((c) => !c.active);
  const confirmed = user.identity_status === 'confirmed';
  return (
    <>
      <PageHeader eyebrow="Consent" title={tenant ? 'Share my passport' : 'Lender access'}
        description={tenant ? 'Nobody can see your rental history unless you authorize them, for a purpose and a limited time. You can withdraw access at any moment.'
          : 'Authorize a bank or microfinance officer to see an aggregate summary of your portfolio. No tenant names or personal data are shared.'}
        actions={<>{!tenant && <Button variant="secondary" href="/reports/lender-preview" icon={Eye}>Preview</Button>}<Button icon={Plus} disabled={!confirmed} onClick={() => setOpen(true)}>Grant access</Button></>} />
      {!confirmed && <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Your identity must be confirmed by an administrator before you can grant access.</div>}

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title={`Active access (${active.length})`} flush>
            {active.length ? (
              <ul className="divide-y divide-stone-100">{active.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <Avatar name={c.grantee_name} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.grantee_name} <span className="font-normal text-stone-500">· {c.institution || ROLE[c.grantee_role]}</span></p>
                    <p className="truncate text-sm text-stone-500">{c.purpose}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-stone-400"><Clock className="size-3" />Granted {dt(c.created_at)} · expires {dt(c.expires_at)}</p>
                  </div>
                  <Button size="sm" variant="danger-outline" icon={ShieldOff} onClick={async () => {
                    if (await action(() => api(`/consents/${c.id}/revoke`, { method: 'POST' }), { confirm: { title: `Withdraw access for ${c.grantee_name}?`, message: 'Their access stops immediately.', danger: true, confirmLabel: 'Withdraw' } })) reload();
                  }}>Withdraw</Button>
                </li>
              ))}</ul>
            ) : <EmptyState icon={Share2} title="No one has access">Grant access when a landlord or lender asks to check your record.</EmptyState>}
          </Card>
          {past.length > 0 && (
            <Card title="Expired or withdrawn" flush>
              <Table>
                <thead><tr><th>Recipient</th><th>Purpose</th><th>Granted</th><th>Ended</th></tr></thead>
                <tbody>{past.map((c) => (
                  <tr key={c.id}><td className="font-medium">{c.grantee_name}</td><td className="max-w-xs truncate text-stone-600">{c.purpose}</td><td>{dt(c.created_at)}</td>
                    <td>{c.revoked_at ? <Badge tone="neutral">Withdrawn {dt(c.revoked_at)}</Badge> : <Badge tone="neutral">Expired {dt(c.expires_at)}</Badge>}</td></tr>
                ))}</tbody>
              </Table>
            </Card>
          )}
        </div>
        <Card title="Who looked" description="Every view of your data is logged." actions={<History className="size-4 text-stone-400" />}>
          {data.accessLog.length ? (
            <ol className="relative space-y-4 border-l border-stone-200 pl-5">{data.accessLog.slice(0, 40).map((a) => {
              const [label, tone] = ACTION[a.action] || [a.action.replaceAll('_', ' '), 'neutral'];
              return (
                <li key={a.id} className="relative">
                  <span className={`absolute -left-[26px] top-1 size-2.5 rounded-full ring-4 ring-white ${tone === 'bad' ? 'bg-rose-500' : 'bg-brand-500'}`} />
                  <p className="text-sm font-medium">{a.actor_name || 'System'}</p>
                  <p className="text-xs text-stone-500">{label} · {ago(a.created_at)}</p>
                </li>
              );
            })}</ol>
          ) : <EmptyState icon={Eye} title="No access yet" />}
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Grant access" description={`Eligible recipients: ${data.granteeRoles.map((r) => ROLE[r]).join(', ')}.`}>
        <Form submitLabel="Grant access" submitIcon={Landmark} onSubmit={async (v) => { const r = await api('/consents', { method: 'POST', body: v }); setOpen(false); reload(); return r; }}>
          <div className="space-y-4">
            <Field label="Recipient's email"><input type="email" name="grantee_email" required className="input" placeholder="officer@bank.rw" /></Field>
            <Field label="Purpose"><input name="purpose" required minLength={5} maxLength={300} className="input" placeholder={tenant ? 'Rental application for a 2-bedroom flat' : 'Loan application for property expansion'} /></Field>
            <Field label="Duration" hint="Access ends automatically."><select name="days" className="input" defaultValue="14">{[3, 7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}</select></Field>
          </div>
        </Form>
      </Modal>
    </>
  );
}
