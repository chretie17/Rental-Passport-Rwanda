'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, CheckCircle2, Clock, AlertTriangle, Share2, Plus, Building2, Wallet, Percent, Home, ShieldCheck, FileCheck2, Scale, Users, Landmark, KeyRound,
} from 'lucide-react';
import { useAuth, useData } from '@/components/Providers';
import { Avatar, Badge, Button, Card, EmptyState, LevelBadge, PageHeader, PageLoading, Progress, StatCard, Table } from '@/components/ui';
import { ColumnChart, RateLine, Ring, StatusTimeline } from '@/components/charts';
import { compact, dt, pct, rwf, greeting, firstName, monthLabel } from '@/lib/format';

function Pending({ items }) {
  const [all, setAll] = useState(false);
  if (!items?.length) return null;
  const shown = all ? items : items.slice(0, 4);
  return (
    <Card className="mb-6 border-amber-200/80 bg-amber-50/40" title={items.length === 1 ? 'One record is waiting for you' : `${items.length} records are waiting for you`}
      description="Someone else entered these. If they’re right, confirm them. If not, open the record and raise a dispute.">
      <ul className="divide-y divide-amber-100">
        {shown.map((p) => (
          <li key={`${p.kind}${p.id}`} className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={p.recorded_by} size="sm" />
              <div className="min-w-0">
                <p className="text-sm text-ink-900"><span className="font-medium">{firstName(p.recorded_by)}</span> {p.kind === 'payment' ? `recorded a payment of ${rwf(p.amount)}` : `recorded a tenancy at ${rwf(p.amount)} a month`}</p>
                <p className="truncate text-xs text-stone-500">{p.property_name} {p.unit_label} · {p.kind === 'payment' ? 'paid' : 'starting'} {dt(p.date)}</p>
              </div>
            </div>
            <Button size="sm" variant="secondary" href={`/tenancies/${p.tenancy_id}`}>Review</Button>
          </li>
        ))}
      </ul>
      {items.length > 4 && <button onClick={() => setAll(!all)} className="mt-2 text-sm font-medium text-amber-800 hover:underline">{all ? 'Show fewer' : `Show ${items.length - 4} more`}</button>}
    </Card>
  );
}

function TenantDashboard({ d, user }) {
  const s = d.summary;
  return (
    <>
      <PageHeader eyebrow="Tenant" title={`${greeting()}, ${firstName(user.full_name)}`} description="Here’s how your rental record looks today."
        actions={<><Button variant="secondary" href="/tenancies/claim" icon={Plus}>Add past tenancy</Button><Button href="/consents" icon={Share2}>Share passport</Button></>} />
      <Pending items={d.pending} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1" title="Your record so far" description="Plain facts, never a hidden score.">
          <div className="flex items-center gap-6">
            <Ring value={s.onTimeRate} label="on time" />
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-600" />{s.on_time + s.on_time_arrangement} on-time months</li>
              <li className="flex items-center gap-2"><Clock className="size-4 text-amber-600" />{s.late} late · {s.partial} partial</li>
              <li className="flex items-center gap-2"><AlertTriangle className="size-4 text-rose-600" />{s.unpaid} unpaid</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand-600" />{s.verifiedAssessed}/{s.assessed} verified</li>
            </ul>
          </div>
          <div className="mt-6 rounded-xl bg-stone-50 p-4 text-sm">
            <p className="flex items-center justify-between"><span className="text-stone-600">Active shares</span><span className="font-semibold">{d.activeShares}</span></p>
            <Link href="/consents" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">Manage who can see it <ArrowRight className="size-3" /></Link>
          </div>
        </Card>
        <Card className="lg:col-span-2" title="The last twelve months" description="What happened with each month’s rent.">
          <StatusTimeline items={d.timeline} />
        </Card>
      </div>
      <Card className="mt-6" title="My tenancies" actions={<Button size="sm" variant="ghost" href="/history">Full passport <ArrowRight className="size-3.5" /></Button>} flush>
        {d.tenancies.length ? (
          <Table>
            <thead><tr><th>Property</th><th>Period</th><th className="num">Rent</th><th>On time</th><th>Verification</th><th /></tr></thead>
            <tbody>{d.tenancies.map((t) => (
              <tr key={t.id}>
                <td><p className="font-medium">{t.property_name} · {t.unit_label}</p><p className="text-xs text-stone-500">{t.district}</p></td>
                <td className="text-stone-600">{dt(t.start_date)} – {t.end_date ? dt(t.end_date) : 'present'}</td>
                <td className="num">{rwf(t.agreed_rent)}</td>
                <td className="w-40"><div className="flex items-center gap-2"><Progress value={t.onTimeRate} /><span className="w-12 text-xs tabular-nums">{pct(t.onTimeRate, 0)}</span></div></td>
                <td><LevelBadge level={t.level} /></td>
                <td className="text-right"><Button size="sm" variant="ghost" href={`/tenancies/${t.id}`}>Open</Button></td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={Home} title="No tenancies yet" action={<Button href="/tenancies/claim" icon={Plus}>Add a tenancy</Button>}>Ask your landlord to record your tenancy, or add a past one yourself.</EmptyState>}
      </Card>
    </>
  );
}

function OwnerDashboard({ d, user }) {
  const t = d.totals;
  return (
    <>
      <PageHeader eyebrow={user.role === 'owner' ? 'Property owner' : 'Property manager'} title={`${greeting()}, ${firstName(user.full_name)}`}
        description={`Here’s how your ${d.propertyCount === 1 ? 'building is' : `${d.propertyCount} buildings are`} doing, ${monthLabel(d.range.from, true)} to ${monthLabel(d.range.to, true)}.`}
        actions={<><Button variant="secondary" href="/reports" icon={Percent}>Performance report</Button><Button href="/properties" icon={Building2}>Properties</Button></>} />
      <Pending items={d.pending} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Occupancy" value={pct(t.occupancyRate)} hint={`${t.occupiedMonths} of ${t.unitMonths} unit-months`} icon={Home} />
        <StatCard label="Rent received" value={rwf(t.received)} hint={`of ${rwf(t.charged)} charged`} icon={Wallet} tone="blue" />
        <StatCard label="Collection rate" value={pct(t.collectionRate)} hint={`On time: ${pct(t.onTimeRate)}`} icon={Percent} tone="gold" />
        <StatCard label="Verified income" value={pct(t.verifiedShare)} hint="confirmed by both parties or evidence" icon={ShieldCheck} tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Rent due and rent received" description="Each month, across all your buildings.">
          <ColumnChart data={d.series.map((m) => ({ period: m.period, values: [m.charged, m.received] }))} series={[{ name: 'Charged' }, { name: 'Received' }]} format={compact} fullFormat={rwf} />
        </Card>
        <Card className="xl:col-span-2" title="Occupancy rate" description="Share of units let each month.">
          <RateLine data={d.series.map((m) => ({ period: m.period, value: m.occupancyRate }))} name="Occupancy" />
        </Card>
      </div>
      <Card className="mt-6" title="Properties" flush>
        <Table>
          <thead><tr><th>Property</th><th className="num">Units</th><th>Occupancy</th><th className="num">Received</th><th className="num">Collection</th><th /></tr></thead>
          <tbody>{d.properties.map((p) => (
            <tr key={p.id}>
              <td><p className="font-medium">{p.name}</p><p className="text-xs text-stone-500">{p.district}</p></td>
              <td className="num">{p.units}</td>
              <td className="w-48"><div className="flex items-center gap-2"><Progress value={p.totals.occupancyRate} /><span className="w-12 text-xs tabular-nums">{pct(p.totals.occupancyRate, 0)}</span></div></td>
              <td className="num">{rwf(p.totals.received)}</td>
              <td className="num">{pct(p.totals.collectionRate)}</td>
              <td className="text-right"><Button size="sm" variant="ghost" href={`/reports/property/${p.id}`}>Report</Button></td>
            </tr>
          ))}</tbody>
        </Table>
      </Card>
    </>
  );
}

function LenderDashboard({ d, user }) {
  return (
    <>
      <PageHeader eyebrow={user.institution || 'Lender'} title={`${greeting()}, ${firstName(user.full_name)}`} description="Data shared with you by property owners and tenants. Access is granted by them and expires automatically." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Active authorizations" value={d.shared.length} icon={Landmark} />
        <StatCard label="Portfolio summaries" value={d.shared.filter((c) => c.scope === 'portfolio_summary').length} icon={Building2} tone="blue" />
        <StatCard label="Rental histories" value={d.shared.filter((c) => c.scope === 'tenant_history').length} icon={Users} tone="gold" />
      </div>
      <Card className="mt-6" title="Shared with you" flush>
        {d.shared.length ? (
          <Table>
            <thead><tr><th>From</th><th>Type</th><th>Purpose</th><th>Expires</th><th /></tr></thead>
            <tbody>{d.shared.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">{c.subject_name}</td>
                <td><Badge tone={c.scope === 'portfolio_summary' ? 'blue' : 'brand'}>{c.scope === 'portfolio_summary' ? 'Portfolio summary' : 'Rental history'}</Badge></td>
                <td className="text-stone-600">{c.purpose}</td><td className="text-stone-600">{dt(c.expires_at)}</td>
                <td className="text-right"><Button size="sm" href={`/shared/${c.scope === 'portfolio_summary' ? 'portfolio' : 'history'}/${c.subject_id}`}>Open</Button></td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={Landmark} title="Nothing shared yet">Ask the applicant to grant your account access from their Rental Passport.</EmptyState>}
      </Card>
    </>
  );
}

function ReviewerDashboard({ d, user }) {
  return (
    <>
      <PageHeader eyebrow="Verification reviewer" title={`${greeting()}, ${firstName(user.full_name)}`} description="Here’s what’s waiting for you: evidence to check and disputes to decide." actions={<Button href="/review" icon={FileCheck2}>Open review queue</Button>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Open disputes" value={d.openDisputes} icon={Scale} tone="violet" />
        <StatCard label="Evidence to review" value={d.pendingEvidence} icon={FileCheck2} tone="gold" />
        <StatCard label="Identities pending" value={d.pendingUsers} icon={Users} tone="slate" />
      </div>
      <Card className="mt-6" title="Latest open disputes" flush>
        {d.recentDisputes.length ? (
          <ul className="divide-y divide-stone-100">{d.recentDisputes.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0"><p className="text-sm font-medium">#{x.id} · {x.entity_type} #{x.entity_id} · {x.raised_by_name}</p><p className="truncate text-sm text-stone-500">{x.reason}</p></div>
              <Button size="sm" href={`/disputes/${x.id}`}>Decide</Button>
            </li>
          ))}</ul>
        ) : <EmptyState icon={CheckCircle2} title="No open disputes">Everything has been reviewed.</EmptyState>}
      </Card>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error } = useData(user.role === 'admin' ? null : '/dashboard');
  if (!data) return <PageLoading error={error} />;
  if (data.role === 'tenant') return <TenantDashboard d={data} user={user} />;
  if (data.role === 'owner' || data.role === 'manager') return <OwnerDashboard d={data} user={user} />;
  if (data.role === 'lender') return <LenderDashboard d={data} user={user} />;
  return <ReviewerDashboard d={data} user={user} />;
}
