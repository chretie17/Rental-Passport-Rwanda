'use client';
import Link from 'next/link';
import { useAuth, useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Review() {
  const { user } = useAuth();
  const { data, error, reload } = useData('/review');
  if (!data) return <Loading error={error} />;
  const decide = async (id, decision) => {
    if (!window.confirm(`Mark this evidence as ${decision}?`)) return;
    try { await api(`/evidence/${id}/review`, { method: 'POST', body: { decision } }); reload(); } catch (e) { alert(e.message); }
  };
  return (
    <>
      <h1>Review queue</h1>
      <Card title={`Evidence waiting (${data.evidence.length})`}>
        <p className="hint">Accepting evidence marks the record as <em>evidence reviewed</em>, a verified level. Open the file and compare it with the record first.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>File</th><th>For</th><th>Uploaded by</th><th>When</th><th /></tr></thead>
          <tbody>{data.evidence.map((e) => (
            <tr key={e.id}><td><a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer">{e.original_name}</a><div className="hint">{e.description}</div></td>
              <td>{e.entity_type} #{e.entity_id} · <Link href={`/tenancies/${e.tenancy.id}`}>{e.tenancy.property_name} · {e.tenancy.unit_label}</Link> ({e.tenancy.tenant_name})</td>
              <td>{e.uploader}</td><td>{dt(e.created_at)}</td>
              <td className="row">{user.role === 'reviewer' ? <>
                <button className="btn small" onClick={() => decide(e.id, 'accepted')}>Accept</button>
                <button className="btn small danger" onClick={() => decide(e.id, 'rejected')}>Reject</button></> : <span className="muted">reviewers decide</span>}</td></tr>
          ))}
          {!data.evidence.length && <tr><td colSpan={5} className="muted">Nothing to review.</td></tr>}</tbody>
        </table></div>
      </Card>
      <Card title={`Open disputes (${data.disputes.length})`}>
        <table><tbody>{data.disputes.map((d) => (
          <tr key={d.id}><td>#{d.id}</td><td>{d.entity_type} #{d.entity_id}</td><td>{d.raised_by_name}</td><td>{d.reason.slice(0, 100)}</td><td>{dt(d.created_at)}</td>
            <td><Link className="btn small" href={`/disputes/${d.id}`}>Decide</Link></td></tr>
        ))}
        {!data.disputes.length && <tr><td className="muted">No open disputes.</td></tr>}</tbody></table>
      </Card>
    </>
  );
}
