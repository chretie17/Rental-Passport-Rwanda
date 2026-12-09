'use client';
import { Card, PortfolioStats } from './ui';
import { dt, pct, rwf } from '@/lib/format';

// What a bank or MFI sees: aggregate occupancy and income per property, with verification level. No tenant data.
export default function LenderSummaryView({ data }) {
  return (
    <>
      {data.consent && <div className="flash warn">Access granted by {data.owner.full_name} for: “{data.consent.purpose}”. Expires {dt(data.consent.expires_at)}. This view is logged.</div>}
      <Card title={`Rental-income summary, ${data.range.from} to ${data.range.to}`}>
        <PortfolioStats t={data.totals} />
        <p className="hint">“Verified income” is the share of received rent confirmed by both landlord and tenant, or backed by reviewed evidence.
          {data.disputedItems > 0 && ` ${data.disputedItems} disputed item(s) are excluded.`} This summary supports, and does not replace, the lender&apos;s own due diligence.</p>
      </Card>
      <Card title="Properties">
        <div className="table-wrap"><table>
          <thead><tr><th>Property</th><th>District</th><th className="num">Units</th><th className="num">Occupancy</th><th className="num">Charged</th>
            <th className="num">Received</th><th className="num">Collection</th><th className="num">On time</th><th className="num">Verified income</th></tr></thead>
          <tbody>{data.properties.map((p) => (
            <tr key={p.name}><td>{p.name}</td><td>{p.district}</td><td className="num">{p.units}</td><td className="num">{pct(p.totals.occupancyRate)}</td>
              <td className="num">{rwf(p.totals.charged)}</td><td className="num">{rwf(p.totals.received)}</td><td className="num">{pct(p.totals.collectionRate)}</td>
              <td className="num">{pct(p.totals.onTimeRate)}</td><td className="num">{pct(p.totals.verifiedShare)}</td></tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
