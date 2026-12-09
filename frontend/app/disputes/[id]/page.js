'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, Loading } from '@/components/ui';
import VersionHistory from '@/components/VersionHistory';
import { METHOD, dt, rwf } from '@/lib/format';

export default function DisputePage() {
  const { id } = useParams();
  const { data, error, reload } = useData(`/disputes/${id}`);
  if (!data) return <Loading error={error} />;
  const { dispute: d, record: r, tenancy: t } = data;
  const proposed = d.proposed || {};
  const badge = d.status === 'open' ? 'dispute' : d.status === 'upheld' ? 'good' : 'muted';
  return (
    <>
      <h1>Dispute #{d.id} <span className={`badge ${badge}`}>{d.status}</span></h1>
      <p className="muted">On {d.entity_type} #{d.entity_id} at <Link href={`/tenancies/${t.id}`}>{t.property_name} · {t.unit_label}</Link> (tenant {t.tenant_name})</p>
      <div className="cols">
        <Card title="The complaint">
          <p><strong>{d.raised_by_name}</strong> on {dt(d.created_at)}:</p>
          <blockquote>{d.reason}</blockquote>
          <h3>Proposed correction</h3>
          {Object.keys(proposed).length === 0 ? <p className="muted">None proposed.</p> : (
            <ul>{Object.entries(proposed).map(([k, v]) => <li key={k}>{k.replace('_', ' ')}: <strong>{k === 'void' ? 'payment never happened' : (typeof v === 'number' ? rwf(v) : v)}</strong></li>)}</ul>
          )}
        </Card>
        <Card title="Record as it stands">
          {!r ? <p className="muted">This payment was voided.</p> : d.entity_type === 'payment' ? (
            <ul><li>Amount: <strong>{rwf(r.amount)}</strong></li><li>Paid on: {r.paid_date}</li><li>Method: {METHOD[r.method]} {r.reference}</li>
              <li>Confirmed by other party: {r.confirmed_by ? 'yes' : 'no'} · Evidence verified: {r.evidence_verified ? 'yes' : 'no'}</li><li>Version {r.version}</li></ul>
          ) : (
            <ul><li>From {r.start_date} to {r.end_date || 'present'}</li><li>Agreed rent: <strong>{rwf(r.agreed_rent)}</strong></li>
              <li>Confirmed: {r.confirmed_by ? 'yes' : 'no'} · Evidence verified: {r.evidence_verified ? 'yes' : 'no'}</li><li>Version {r.version}</li></ul>
          )}
          <h3>Evidence on this record</h3>
          {!data.evidence.length ? <p className="muted">None.</p> : (
            <ul>{data.evidence.map((e) => <li key={e.id}><a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer">{e.original_name}</a> ({e.status})</li>)}</ul>
          )}
          <VersionHistory versions={data.versions} />
        </Card>
      </div>

      {d.status !== 'open' && (
        <Card title="Decision">
          <p><strong>{d.status === 'upheld' ? 'Upheld' : 'Rejected'}</strong> by {d.reviewer_name} on {dt(d.resolved_at)}.</p>
          <p>{d.outcome}</p>
        </Card>
      )}

      {data.canResolve && r && (
        <Card title="Reviewer decision">
          <p className="hint">Check the evidence with both parties. If upheld, the correction below is saved as a new version linked to this dispute; the original stays in the history.</p>
          <Form reset={false} className="form" onSubmit={async (v) => { const res = await api(`/disputes/${d.id}/resolve`, { method: 'POST', body: { ...v, void: v.void === 'yes' } }); await reload(); return res; }}>
            <label>Decision
              <select name="decision" required><option value="upheld">Uphold – the record is wrong</option><option value="rejected">Reject – the record stands</option></select>
            </label>
            {d.entity_type === 'payment' ? (
              <div className="row">
                <label>Correct amount <input type="number" name="amount" min="1" defaultValue={proposed.amount || r.amount} /></label>
                <label>Correct date <input type="date" name="paid_date" defaultValue={proposed.paid_date || r.paid_date} /></label>
                <label className="check"><input type="checkbox" name="void" value="yes" defaultChecked={!!proposed.void} /> Void the payment</label>
              </div>
            ) : (
              <div className="row">
                <label>Agreed rent <input type="number" name="agreed_rent" min="1" defaultValue={proposed.agreed_rent || r.agreed_rent} /></label>
                <label>Start <input type="date" name="start_date" defaultValue={proposed.start_date || r.start_date} /></label>
                <label>End <input type="date" name="end_date" defaultValue={proposed.end_date || r.end_date || ''} /></label>
              </div>
            )}
            <label>Outcome (sent to both parties) <textarea name="outcome" required minLength={5} maxLength={1000} /></label>
            <button className="btn primary">Record decision</button>
          </Form>
        </Card>
      )}
    </>
  );
}
