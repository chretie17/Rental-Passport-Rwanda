'use client';
import Link from 'next/link';
import { useData } from '@/components/AuthProvider';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Shared() {
  const { data, error } = useData('/shared');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Shared with me</h1>
      <Card>
        {!data.consents.length && <p className="muted">Nobody has shared data with you right now. Tenants and owners grant access themselves, and it expires automatically.</p>}
        <table><tbody>{data.consents.map((c) => (
          <tr key={c.id}><td>{c.subject_name}</td><td>{c.scope === 'portfolio_summary' ? 'Portfolio summary' : 'Rental history'}</td><td>{c.purpose}</td>
            <td>until {dt(c.expires_at)}</td>
            <td><Link className="btn small" href={`/shared/${c.scope === 'portfolio_summary' ? 'portfolio' : 'history'}/${c.subject_id}`}>View</Link></td></tr>
        ))}</tbody></table>
      </Card>
    </>
  );
}
