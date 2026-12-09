'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Home, Wallet, Percent, ShieldCheck, Eye } from 'lucide-react';
import { useAuth, useData } from '@/components/Providers';
import { Button, Card, PageHeader, PageLoading, Progress, StatCard, Table } from '@/components/ui';
import { ColumnChart, RateLine } from '@/components/charts';
import RangePicker from '@/components/RangePicker';
import { compact, pct, rwf } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

function Reports() {
  const q = useSearchParams();
  const { user } = useAuth();
  const qs = q.get('from') ? `?from=${q.get('from')}&to=${q.get('to')}` : '';
  const { data, error } = useData(`/reports${qs}`);
  if (!data) return <PageLoading error={error} />;
  const t = data.totals;
  return (
    <>
      <PageHeader title="Property performance" description="Occupancy, rent charged versus received, collection and on-time payment, by property and month."
        actions={<><RangePicker key={qs} range={data.range} /><PrintButton />{user.role === 'owner' && <Button variant="secondary" href="/reports/lender-preview" icon={Eye}>Lender view</Button>}</>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Occupancy" value={pct(t.occupancyRate)} hint={`${t.occupiedMonths} of ${t.unitMonths} unit-months`} icon={Home} />
        <StatCard label="Received" value={rwf(t.received)} hint={`of ${rwf(t.charged)} charged · potential ${rwf(t.potential)}`} icon={Wallet} tone="blue" />
        <StatCard label="Collection / on time" value={`${pct(t.collectionRate, 0)} / ${pct(t.onTimeRate, 0)}`} icon={Percent} tone="gold" />
        <StatCard label="Verified income" value={pct(t.verifiedShare)} hint={data.disputedItems ? `${data.disputedItems} disputed item(s) excluded` : 'no disputes excluded'} icon={ShieldCheck} tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Rent charged vs received"><ColumnChart data={data.series.map((m) => ({ period: m.period, values: [m.charged, m.received] }))} series={[{ name: 'Charged' }, { name: 'Received' }]} format={compact} fullFormat={rwf} /></Card>
        <Card className="xl:col-span-2" title="On-time payment rate"><RateLine data={data.series.map((m) => ({ period: m.period, value: m.onTimeRate }))} name="On time" /></Card>
      </div>
      <Card className="mt-6" title="By property" flush>
        <Table>
          <thead><tr><th>Property</th><th className="num">Units</th><th>Occupancy</th><th className="num">Charged</th><th className="num">Received</th><th className="num">Collection</th><th className="num">On time</th><th className="num">Verified</th><th /></tr></thead>
          <tbody>{data.properties.map((p) => (
            <tr key={p.id}><td><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.district}</p></td><td className="num">{p.units}</td>
              <td className="w-40"><div className="flex items-center gap-2"><Progress value={p.totals.occupancyRate} /><span className="w-10 text-xs tabular-nums">{pct(p.totals.occupancyRate, 0)}</span></div></td>
              <td className="num">{rwf(p.totals.charged)}</td><td className="num">{rwf(p.totals.received)}</td><td className="num">{pct(p.totals.collectionRate)}</td>
              <td className="num">{pct(p.totals.onTimeRate)}</td><td className="num">{pct(p.totals.verifiedShare)}</td>
              <td className="text-right"><Button size="sm" variant="secondary" href={`/reports/property/${p.id}${qs}`}>Monthly</Button></td></tr>
          ))}</tbody>
        </Table>
      </Card>
    </>
  );
}
export default function Page() { return <Suspense><Reports /></Suspense>; }
