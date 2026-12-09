'use client';
import { useData } from '@/components/AuthProvider';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Integrity() {
  const { data, error, reload } = useData('/admin/integrity');
  if (!data) return <Loading error={error} />;
  const { result } = data;
  return (
    <>
      <h1>Record integrity</h1>
      <Card>
        {result.ok
          ? <p className="ok"><strong>✓ Ledger intact.</strong> All {result.checked} record versions match their SHA-256 hash chain.</p>
          : <p className="broken"><strong>✗ Tampering detected</strong> at ledger entry #{result.brokenAt}. Records from that point cannot be trusted.</p>}
        <p className="hint">Each version of a tenancy or payment stores the hash of the version before it. Changing any past entry breaks the chain from that point. Updates and deletes are also blocked by the database.</p>
        <button className="btn" onClick={reload}>Check again</button>
      </Card>
      <Card title="Latest ledger entries">
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Record</th><th>Version</th><th>Reason</th><th>By</th><th>When</th><th>Hash</th><th>Previous</th></tr></thead>
          <tbody>{data.recent.map((v) => (
            <tr key={v.id}><td>{v.id}</td><td>{v.entity_type} #{v.entity_id}</td><td>v{v.version}</td><td>{v.reason}</td><td>{v.actor_name || '—'}</td>
              <td>{dt(v.created_iso)}</td><td className="mono">{v.hash.slice(0, 12)}…</td><td className="mono">{v.prev_hash.slice(0, 12)}…</td></tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
