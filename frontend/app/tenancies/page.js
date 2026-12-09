'use client';
import Link from 'next/link';
import { useAuth, useData } from '@/components/AuthProvider';
import { Card, LevelBadge, Loading } from '@/components/ui';
import { levelOf, rwf } from '@/lib/format';

export default function Tenancies() {
  const { user } = useAuth();
  const { data, error } = useData('/tenancies');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Tenancies</h1>
      {user.role === 'tenant' && <p><Link className="btn" href="/tenancies/claim">Add a past or current tenancy</Link></p>}
      <Card>
        <div className="table-wrap"><table>
          <thead><tr><th>Property</th><th>Unit</th><th>Tenant</th><th>From</th><th>To</th><th className="num">Rent</th><th>Verification</th><th /></tr></thead>
          <tbody>
            {data.tenancies.map((t) => (
              <tr key={t.id}><td>{t.property_name} <small className="muted">{t.district}</small></td><td>{t.unit_label}</td><td>{t.tenant_name}</td>
                <td>{t.start_date}</td><td>{t.end_date || 'current'}</td><td className="num">{rwf(t.agreed_rent)}</td>
                <td><LevelBadge level={levelOf(t, t.disputed)} /></td>
                <td><Link className="btn small" href={`/tenancies/${t.id}`}>Open</Link></td></tr>
            ))}
            {!data.tenancies.length && <tr><td colSpan={8} className="muted">No tenancies yet.</td></tr>}
          </tbody>
        </table></div>
      </Card>
    </>
  );
}
