'use client';
import Link from 'next/link';
import { Users, UserCheck, Building2, KeyRound, Wallet, Scale, FileCheck2, Share2, Fingerprint, ShieldAlert, ArrowRight, Activity } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoading, StatCard } from '@/components/ui';
import { BarList, ColumnChart } from '@/components/charts';
import { ROLE, ago, compact, pct, rwf, greeting } from '@/lib/format';

export default function AdminOverview() {
  const { data, error } = useData('/admin/stats');
  if (!data) return <PageLoading error={error} />;
  const s = data.stats;
  return (
    <>
      <PageHeader eyebrow="Administration" title={`${greeting()}`} description="Here’s how Rental Passport is doing: accounts, records, verification and security."
        actions={<><Button variant="secondary" href="/admin/audit" icon={Activity}>Audit log</Button><Button href="/admin/users" icon={Users}>Manage users</Button></>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Users" value={s.users} hint={`${s.pendingUsers} awaiting identity check`} icon={Users} />
        <StatCard label="Properties / units" value={`${s.properties} / ${s.units}`} hint={`${s.activeTenancies} active tenancies`} icon={Building2} tone="blue" />
        <StatCard label="Payments verified" value={pct(s.payments ? s.verifiedPayments / s.payments : null)} hint={`${s.verifiedPayments} of ${s.payments} payments`} icon={Wallet} tone="gold" />
        <StatCard label="Open disputes" value={s.openDisputes} hint={`${s.resolvedDisputes} resolved`} icon={Scale} tone="violet" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Evidence to review" value={s.pendingEvidence} icon={FileCheck2} tone="slate" />
        <StatCard label="Active consents" value={s.activeConsents} icon={Share2} tone="slate" />
        <StatCard label="Ledger entries" value={s.ledgerEntries.toLocaleString('en-US')} icon={Fingerprint} tone="slate" />
        <StatCard label="Failed sign-ins (24h)" value={s.failedLogins24h} icon={ShieldAlert} tone={s.failedLogins24h > 10 ? 'rose' : 'slate'} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Payment volume by month" description="Amounts recorded, split by verification status.">
          <ColumnChart stacked data={data.volume.map((v) => ({ period: v.period, values: [v.verified, v.unverified] }))}
            series={[{ name: 'Verified' }, { name: 'Not yet verified' }]} format={compact} fullFormat={rwf} />
        </Card>
        <Card title="Users by role">
          <BarList items={data.byRole.map((r) => ({ label: ROLE[r.role], value: r.n }))} />
          <div className="mt-6 border-t border-stone-100 pt-4">
            <p className="mb-3 text-sm font-medium text-stone-700">New accounts per month</p>
            <ColumnChart data={data.signups.map((x) => ({ period: x.period, values: [x.n] }))} series={[{ name: 'New accounts' }]} height={140} format={(v) => String(Math.round(v))} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Identity checks waiting" actions={<Button size="sm" variant="ghost" href="/admin/users?status=pending">View all <ArrowRight className="size-3.5" /></Button>} flush>
          {data.pending.length ? (
            <ul className="divide-y divide-stone-100">{data.pending.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={u.full_name} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{u.full_name}</p><p className="truncate text-xs text-stone-500">{u.email} · {ago(u.created_at)}</p></div>
                <Badge>{ROLE[u.role]}</Badge>
              </li>
            ))}</ul>
          ) : <EmptyState icon={UserCheck} title="All identities checked" />}
        </Card>
        <Card title="Recent activity" actions={<Button size="sm" variant="ghost" href="/admin/audit">Audit log <ArrowRight className="size-3.5" /></Button>} flush>
          <ul className="divide-y divide-stone-100">{data.recent.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <div className="min-w-0"><p className="truncate"><span className="font-medium">{a.actor_name || 'Anonymous'}</span> <span className="text-stone-500">· {a.action.replaceAll('_', ' ')}</span></p>
                {a.entity_type && <p className="text-xs text-stone-400">{a.entity_type} #{a.entity_id}</p>}</div>
              <span className="shrink-0 text-xs text-stone-400">{ago(a.created_at)}</span>
            </li>
          ))}</ul>
        </Card>
      </div>
      <p className="mt-6 text-xs text-stone-400">Need to check records directly? See <Link href="/properties" className="underline">properties</Link>, <Link href="/tenancies" className="underline">tenancies</Link> and the <Link href="/admin/integrity" className="underline">integrity check</Link>.</p>
    </>
  );
}
