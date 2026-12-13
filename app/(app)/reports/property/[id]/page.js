'use client';
import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Home, Wallet, Percent, ShieldCheck, Building2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Button, Card, PageHeader, PageLoading, StatCard, Table } from '@/components/ui';
import { ColumnChart, RateLine } from '@/components/charts';
import RangePicker from '@/components/RangePicker';
import { compact, monthLabel, pct, rwf } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

function PropertyReport() {
  const { id } = useParams();
  const q = useSearchParams();
  const qs = q.get('from') ? `?from=${q.get('from')}&to=${q.get('to')}` : '';
  const { data, error } = useData(`/reports/property/${id}${qs}`);
  if (!data) return <PageLoading error={error} />;
  const t = data.totals;
  return (
    <>
      <PageHeader eyebrow="Performance report" title={data.property.name} description={`${data.property.district} · ${data.units.length} units`}
        actions={<><RangePicker key={qs} range={data.range} /><PrintButton /><Button variant="secondary" href={`/properties/${data.property.id}`} icon={Building2}>Manage</Button></>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Occupancy" value={pct(t.occupancyRate)} icon={Home} />
        <StatCard label="Received" value={rwf(t.received)} hint={`of ${rwf(t.charged)} charged`} icon={Wallet} tone="blue" />
        <StatCard label="Collection rate" value={pct(t.collectionRate)} hint={`On time ${pct(t.onTimeRate)}`} icon={Percent} tone="gold" />
        <StatCard label="Verified income" value={pct(t.verifiedShare)} icon={ShieldCheck} tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Rent charged vs received"><ColumnChart data={data.series.map((m) => ({ period: m.period, values: [m.charged, m.received] }))} series={[{ name: 'Charged' }, { name: 'Received' }]} format={compact} fullFormat={rwf} /></Card>
        <Card className="xl:col-span-2" title="Occupancy rate"><RateLine data={data.series.map((m) => ({ period: m.period, value: m.occupancyRate }))} name="Occupancy" /></Card>
      </div>
      <Card className="mt-6" title="Month by month" description="Months not yet past their deadline are not counted in on-time figures." flush>
        <Table>
          <thead><tr><th>Month</th><th className="num">Let</th><th className="num">Potential</th><th className="num">Charged</th><th className="num">Received</th><th className="num">Collection</th><th className="num">On time</th><th className="num">Late</th><th className="num">Partial / unpaid</th></tr></thead>
          <tbody>{[...data.months].reverse().map((m) => (
            <tr key={m.period}><td className="font-medium">{monthLabel(m.period, true)}</td><td className="num">{m.occupied}/{m.units}</td>
              <td className="num">{rwf(m.potential)}</td><td className="num">{rwf(m.charged)}</td><td className="num">{rwf(m.received)}</td><td className="num">{pct(m.collectionRate)}</td>
              <td className="num">{m.summary.on_time + m.summary.on_time_arrangement}</td><td className="num">{m.summary.late}</td><td className="num">{m.summary.partial + m.summary.unpaid}</td></tr>
          ))}</tbody>
        </Table>
      </Card>
    </>
  );
}
export default function Page() { return <Suspense><PropertyReport /></Suspense>; }
