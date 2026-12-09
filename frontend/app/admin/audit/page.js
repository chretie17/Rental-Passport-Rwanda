'use client';
import { useData } from '@/components/AuthProvider';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Audit() {
  const { data, error } = useData('/admin/audit');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Audit log</h1>
      <Card>
        <p className="hint">Every sign-in, view of shared data and change is recorded. The log is append-only at the database level. Latest 500 entries.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Record</th><th>Whose data</th><th>Details</th><th>IP</th></tr></thead>
          <tbody>{data.entries.map((a) => (
            <tr key={a.id}><td>{dt(a.created_at)}</td><td>{a.actor_name || '—'}</td><td><code>{a.action}</code></td>
              <td>{a.entity_type ? `${a.entity_type} #${a.entity_id}` : ''}</td><td>{a.subject_name || ''}</td>
              <td className="mono">{a.details}</td><td className="mono">{a.ip}</td></tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
