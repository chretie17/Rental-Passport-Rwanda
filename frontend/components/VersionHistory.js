'use client';
import { dt } from '@/lib/format';

// The append-only ledger for one record: every version, who made it and why.
export default function VersionHistory({ versions }) {
  return (
    <details>
      <summary>Version history ({versions.length})</summary>
      <div className="table-wrap"><table>
        <thead><tr><th>#</th><th>When</th><th>By</th><th>Reason</th><th>Hash</th></tr></thead>
        <tbody>{versions.map((v) => (
          <tr key={v.id}><td>v{v.version}</td><td>{dt(v.created_iso)}</td><td>{v.actor_name || '—'}</td>
            <td>{v.reason}{v.dispute_id ? ` (dispute #${v.dispute_id})` : ''}</td><td className="mono">{v.hash.slice(0, 16)}…</td></tr>
        ))}</tbody>
      </table></div>
    </details>
  );
}
