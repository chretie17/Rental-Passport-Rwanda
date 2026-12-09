'use client';
import { useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, Loading } from '@/components/ui';
import { ROLE, dt } from '@/lib/format';

const ACTIONS = {
  view_history: 'Viewed your rental history', view_portfolio: 'Viewed your portfolio summary',
  view_history_denied: 'Tried to view your history without permission (refused)', view_portfolio_denied: 'Tried to view your summary without permission (refused)',
  evidence_view: 'Opened evidence', tenancy_create: 'Recorded a tenancy', tenancy_confirm: 'Confirmed a tenancy', payment_create: 'Recorded a payment',
  payment_confirm: 'Confirmed a payment', dispute_open: 'Raised a dispute', dispute_upheld: 'Upheld a dispute', dispute_rejected: 'Rejected a dispute',
  evidence_accepted: 'Accepted evidence', evidence_rejected: 'Rejected evidence', evidence_upload: 'Uploaded evidence', arrangement_set: 'Recorded a payment arrangement',
  tenancy_end: 'Ended a tenancy', identity_confirmed: 'Confirmed your identity',
};

export default function Consents() {
  const { data, error, reload } = useData('/consents');
  if (!data) return <Loading error={error} />;
  const tenant = data.scope === 'tenant_history';
  return (
    <>
      <h1>Who can see my data</h1>
      <Card title={tenant ? 'Share my rental history' : 'Share my portfolio summary with a lender'}>
        <p className="hint">{tenant
          ? 'Give a named landlord, property manager or lender time-limited access to your rental passport. You can withdraw it at any time.'
          : 'Give a named bank or microfinance officer time-limited access to your aggregate occupancy and rental-income summary. No tenant names are shared.'}</p>
        <Form className="form grid" onSubmit={async (v) => { const r = await api('/consents', { method: 'POST', body: v }); await reload(); return r; }}>
          <label>Their account email <input type="email" name="grantee_email" required /></label>
          <label>For how many days (1–90) <input type="number" name="days" min="1" max="90" defaultValue="14" required /></label>
          <label>Purpose <input name="purpose" required minLength={5} maxLength={300} placeholder={tenant ? 'e.g. Application for flat B2' : 'e.g. Renovation loan application'} /></label>
          <button className="btn primary">Grant access</button>
        </Form>
        <p className="hint">Eligible accounts: {data.granteeRoles.map((r) => ROLE[r]).join(', ')}.</p>
      </Card>
      <Card title="Access I have granted">
        <div className="table-wrap"><table>
          <thead><tr><th>To</th><th>Purpose</th><th>Granted</th><th>Expires</th><th>Status</th><th /></tr></thead>
          <tbody>{data.consents.map((c) => (
            <tr key={c.id}><td>{c.grantee_name} <small className="muted">{ROLE[c.grantee_role]}{c.institution ? `, ${c.institution}` : ''}</small></td>
              <td>{c.purpose}</td><td>{dt(c.created_at)}</td><td>{dt(c.expires_at)}</td>
              <td>{c.active ? <span className="badge good">active</span> : <span className="badge muted">{c.revoked_at ? 'withdrawn' : 'expired'}</span>}</td>
              <td>{c.active && <button className="btn small danger" onClick={async () => {
                if (!window.confirm('Withdraw this access now?')) return;
                await api(`/consents/${c.id}/revoke`, { method: 'POST' }); reload();
              }}>Withdraw</button>}</td></tr>
          ))}
          {!data.consents.length && <tr><td colSpan={6} className="muted">You have not shared your data with anyone.</td></tr>}</tbody>
        </table></div>
      </Card>
      <Card title="Activity on my data by others">
        <div className="table-wrap"><table>
          <thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead>
          <tbody>{data.accessLog.map((a) => (
            <tr key={a.id}><td>{dt(a.created_at)}</td><td>{a.actor_name || 'System'} <small className="muted">{ROLE[a.actor_role] || ''}{a.institution ? `, ${a.institution}` : ''}</small></td>
              <td>{ACTIONS[a.action] || a.action}</td></tr>
          ))}
          {!data.accessLog.length && <tr><td colSpan={3} className="muted">No activity yet.</td></tr>}</tbody>
        </table></div>
      </Card>
    </>
  );
}
