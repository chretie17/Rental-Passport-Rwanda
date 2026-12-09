'use client';
import Link from 'next/link';
import { useAuth, useData } from '@/components/AuthProvider';
import { Card, Loading, Stat, Summary, PortfolioStats } from '@/components/ui';
import { dt, rwf } from '@/lib/format';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error } = useData('/dashboard');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Welcome, {user.full_name}</h1>
      {data.pending?.length > 0 && (
        <Card title={`Waiting for your confirmation (${data.pending.length})`} className="attention">
          <p className="muted">The other party entered these records. Confirm them if they are correct, or open them to raise a dispute.</p>
          <div className="table-wrap"><table>
            <thead><tr><th>Type</th><th>Property</th><th>Date</th><th className="num">Amount</th><th /></tr></thead>
            <tbody>{data.pending.map((p) => (
              <tr key={`${p.kind}${p.id}`}><td>{p.kind}</td><td>{p.property_name} · {p.unit_label}</td><td>{p.date}</td>
                <td className="num">{rwf(p.amount)}</td><td><Link className="btn small" href={`/tenancies/${p.tenancy_id}`}>Open</Link></td></tr>
            ))}</tbody>
          </table></div>
        </Card>
      )}

      {data.role === 'tenant' && (
        <Card title="My rental passport at a glance">
          <Summary s={data.summary} />
          <div className="row">
            <Link className="btn primary" href="/history">View full passport</Link>
            <Link className="btn" href="/consents">Share with a landlord or lender</Link>
            <Link className="btn" href="/tenancies/claim">Add a past tenancy</Link>
          </div>
        </Card>
      )}

      {(data.role === 'owner' || data.role === 'manager') && (
        <Card title={`Portfolio: ${data.propertyCount} properties, ${data.range.from} to ${data.range.to}`}>
          <PortfolioStats t={data.totals} />
          <div className="row">
            <Link className="btn primary" href="/reports">Full report</Link>
            <Link className="btn" href="/properties">Manage properties</Link>
          </div>
        </Card>
      )}

      {data.role === 'lender' && (
        <Card title="Shared with you">
          {!data.shared.length && <p className="muted">No owner or tenant has granted you access yet. Access is always granted by the person concerned and expires automatically.</p>}
          <table><tbody>{data.shared.map((c) => (
            <tr key={c.id}><td>{c.subject_name}</td><td>{c.scope === 'portfolio_summary' ? 'Portfolio summary' : 'Rental history'}</td>
              <td>{c.purpose}</td><td>until {dt(c.expires_at)}</td>
              <td><Link className="btn small" href={`/shared/${c.scope === 'portfolio_summary' ? 'portfolio' : 'history'}/${c.subject_id}`}>View</Link></td></tr>
          ))}</tbody></table>
        </Card>
      )}

      {(data.role === 'reviewer' || data.role === 'admin') && (
        <Card title="Work queue">
          <div className="stats">
            <Stat n={data.openDisputes} label="open disputes" />
            <Stat n={data.pendingEvidence} label="evidence to review" />
            {data.role === 'admin' && <Stat n={data.pendingUsers} label="identities to confirm" />}
          </div>
          <div className="row">
            <Link className="btn primary" href="/review">Open review queue</Link>
            {data.role === 'admin' && <Link className="btn" href="/admin/users">Confirm identities</Link>}
          </div>
        </Card>
      )}
    </>
  );
}
