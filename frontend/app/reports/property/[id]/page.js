'use client';
import Link from 'next/link';
import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { Card, Loading, PortfolioStats } from '@/components/ui';
import RangePicker from '@/components/RangePicker';
import { pct, rwf } from '@/lib/format';

function PropertyReport() {
  const { id } = useParams();
  const q = useSearchParams();
  const qs = q.get('from') ? `?from=${q.get('from')}&to=${q.get('to')}` : '';
  const { data, error } = useData(`/reports/property/${id}${qs}`);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Performance: {data.property.name}</h1>
      <p className="muted">{data.property.district} · {data.units.length} units · <Link href={`/properties/${data.property.id}`}>Manage property</Link></p>
      <RangePicker key={qs} range={data.range} />
      <Card title="Totals"><PortfolioStats t={data.totals} /></Card>
      <Card title="Month by month">
        <div className="table-wrap"><table>
          <thead><tr><th>Month</th><th className="num">Occupied</th><th className="num">Occupancy</th><th className="num">Potential</th><th className="num">Charged</th>
            <th className="num">Received</th><th className="num">Collection</th><th className="num">On time</th><th className="num">Late</th><th className="num">Partial / unpaid</th></tr></thead>
          <tbody>{data.months.map((m) => (
            <tr key={m.period}><td>{m.period}</td><td className="num">{m.occupied}/{m.units}</td><td className="num">{pct(m.occupancyRate)}</td>
              <td className="num">{rwf(m.potential)}</td><td className="num">{rwf(m.charged)}</td><td className="num">{rwf(m.received)}</td>
              <td className="num">{pct(m.collectionRate)}</td><td className="num">{m.summary.on_time + m.summary.on_time_arrangement}</td>
              <td className="num">{m.summary.late}</td><td className="num">{m.summary.partial + m.summary.unpaid}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="hint">Occupancy counts units with a tenancy during the month. Received is income paid against that month&apos;s rent.
          Months not yet past their deadline are not counted in on-time figures.</p>
      </Card>
    </>
  );
}

export default function Page() { return <Suspense><PropertyReport /></Suspense>; }
