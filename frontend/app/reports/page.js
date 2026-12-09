'use client';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth, useData } from '@/components/AuthProvider';
import { Card, Loading, PortfolioStats } from '@/components/ui';
import RangePicker from '@/components/RangePicker';
import { pct, rwf } from '@/lib/format';

function Reports() {
  const q = useSearchParams();
  const { user } = useAuth();
  const qs = q.get('from') ? `?from=${q.get('from')}&to=${q.get('to')}` : '';
  const { data, error } = useData(`/reports${qs}`);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Property performance</h1>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <RangePicker key={qs} range={data.range} />
        {user.role === 'owner' && <Link className="btn" href="/reports/lender-preview">Preview what a lender sees</Link>}
      </div>
      <Card title={`Portfolio ${data.range.from} to ${data.range.to}`}>
        <PortfolioStats t={data.totals} />
        {data.disputedItems > 0 && <p className="hint">{data.disputedItems} disputed item(s) excluded until reviewed.</p>}
      </Card>
      <Card title="By property">
        <div className="table-wrap"><table>
          <thead><tr><th>Property</th><th className="num">Units</th><th className="num">Occupancy</th><th className="num">Charged</th><th className="num">Received</th>
            <th className="num">Collection</th><th className="num">On time</th><th className="num">Verified income</th><th /></tr></thead>
          <tbody>{data.properties.map((p) => (
            <tr key={p.id}><td>{p.name} <small className="muted">{p.district}</small></td><td className="num">{p.units}</td>
              <td className="num">{pct(p.totals.occupancyRate)}</td><td className="num">{rwf(p.totals.charged)}</td><td className="num">{rwf(p.totals.received)}</td>
              <td className="num">{pct(p.totals.collectionRate)}</td><td className="num">{pct(p.totals.onTimeRate)}</td><td className="num">{pct(p.totals.verifiedShare)}</td>
              <td><Link className="btn small" href={`/reports/property/${p.id}${qs}`}>Monthly</Link></td></tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}

export default function Page() { return <Suspense><Reports /></Suspense>; }
