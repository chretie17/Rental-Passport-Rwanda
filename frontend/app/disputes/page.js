'use client';
import Link from 'next/link';
import { useData } from '@/components/AuthProvider';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

const DisputeBadge = ({ status }) => (
  <span className={`badge ${status === 'open' ? 'dispute' : status === 'upheld' ? 'good' : 'muted'}`}>{status}</span>
);

export default function Disputes() {
  const { data, error } = useData('/disputes');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Disputes</h1>
      <Card>
        <p className="hint">Raise a dispute from a tenancy page. While it is open the record is excluded from performance figures; a reviewer decides, and any correction is saved as a new version.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Record</th><th>Raised by</th><th>Reason</th><th>Opened</th><th>Status</th><th /></tr></thead>
          <tbody>{data.disputes.map((d) => (
            <tr key={d.id}><td>{d.id}</td><td>{d.entity_type} #{d.entity_id}</td><td>{d.raised_by_name}</td><td>{d.reason.slice(0, 90)}</td>
              <td>{dt(d.created_at)}</td><td><DisputeBadge status={d.status} /></td><td><Link className="btn small" href={`/disputes/${d.id}`}>Open</Link></td></tr>
          ))}
          {!data.disputes.length && <tr><td colSpan={7} className="muted">No disputes.</td></tr>}</tbody>
        </table></div>
      </Card>
    </>
  );
}
