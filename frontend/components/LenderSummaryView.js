'use client';
import { Home, Wallet, Percent, ShieldCheck, Info } from 'lucide-react';
import { Card, Progress, StatCard, Table } from './ui';
import { ColumnChart } from './charts';
import { compact, dt, pct, rwf } from '@/lib/format';

// What a bank or MFI sees: aggregate occupancy and income per property with verification level. No tenant data.
export default function LenderSummaryView({ data }) {
  const t = data.totals;
  return (
    <div className="space-y-6">
      {data.consent && (
        <div className="flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          <Info className="mt-0.5 size-5 shrink-0" />
          <p>Access granted by <strong>{data.owner.full_name}</strong> for “{data.consent.purpose}”. Expires {dt(data.consent.expires_at)}. Every view is logged and visible to the owner.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Occupancy" value={pct(t.occupancyRate)} hint={`${t.occupiedMonths} of ${t.unitMonths} unit-months`} icon={Home} />
        <StatCard label="Rent received (12 months)" value={rwf(t.received)} hint={`of ${rwf(t.charged)} charged`} icon={Wallet} tone="blue" />
        <StatCard label="Collection rate" value={pct(t.collectionRate)} hint={`On time ${pct(t.onTimeRate)}`} icon={Percent} tone="gold" />
        <StatCard label="Verified income" value={pct(t.verifiedShare)} hint="confirmed by both parties or by evidence" icon={ShieldCheck} tone="violet" />
      </div>
      <Card title={`Rental income, ${data.range.from} to ${data.range.to}`} description={`Disputed items excluded: ${data.disputedItems}. This summary supports, and does not replace, your own due diligence.`}>
        <ColumnChart data={data.series.map((m) => ({ period: m.period, values: [m.charged, m.received] }))} series={[{ name: 'Charged' }, { name: 'Received' }]} format={compact} fullFormat={rwf} />
      </Card>
      <Card title="By property" flush>
        <Table>
          <thead><tr><th>Property</th><th className="num">Units</th><th>Occupancy</th><th className="num">Charged</th><th className="num">Received</th><th className="num">Collection</th><th className="num">Verified</th></tr></thead>
          <tbody>{data.properties.map((p) => (
            <tr key={p.name}><td><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.district}</p></td><td className="num">{p.units}</td>
              <td className="w-44"><div className="flex items-center gap-2"><Progress value={p.totals.occupancyRate} /><span className="w-10 text-xs tabular-nums">{pct(p.totals.occupancyRate, 0)}</span></div></td>
              <td className="num">{rwf(p.totals.charged)}</td><td className="num">{rwf(p.totals.received)}</td><td className="num">{pct(p.totals.collectionRate)}</td><td className="num">{pct(p.totals.verifiedShare)}</td></tr>
          ))}</tbody>
        </Table>
      </Card>
    </div>
  );
}
