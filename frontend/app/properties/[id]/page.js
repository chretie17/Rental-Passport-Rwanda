'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth, useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, LevelBadge, Loading } from '@/components/ui';
import { levelOf, rwf } from '@/lib/format';

export default function PropertyPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, reload } = useData(`/properties/${id}`);
  if (!data) return <Loading error={error} />;
  const { property: p, units, managers, tenancies, isOwner } = data;
  const post = (path) => async (v) => { const r = await api(path, { method: 'POST', body: v }); await reload(); return r; };
  return (
    <>
      <h1>{p.name}</h1>
      <p className="muted">{p.district}{p.sector ? `, ${p.sector}` : ''} · Owner: {p.owner_name} · <Link href={`/reports/property/${p.id}`}>Performance report</Link></p>
      <div className="cols">
        <Card title="Units">
          <table>
            <thead><tr><th>Unit</th><th className="num">Bedrooms</th><th className="num">Listed rent</th><th>Current tenant</th></tr></thead>
            <tbody>{units.map((u) => (
              <tr key={u.id}><td>{u.label}</td><td className="num">{u.bedrooms}</td><td className="num">{rwf(u.monthly_rent)}</td><td>{u.current_tenant || <span className="muted">Vacant</span>}</td></tr>
            ))}</tbody>
          </table>
          <Form className="form inline" onSubmit={post(`/properties/${p.id}/units`)}>
            <input name="label" placeholder="Unit label, e.g. A3" required maxLength={40} />
            <input name="bedrooms" type="number" min="0" max="20" defaultValue="1" aria-label="Bedrooms" style={{ width: 80 }} />
            <input name="monthly_rent" type="number" min="1" placeholder="Monthly rent (RWF)" required />
            <button className="btn">Add unit</button>
          </Form>
        </Card>
        <Card title="Managers">
          <ul className="list">
            {managers.map((m) => (
              <li key={m.id}>{m.full_name} ({m.email}){' '}
                {isOwner && <button className="link" onClick={async () => {
                  if (!window.confirm('Remove this manager?')) return;
                  await api(`/properties/${p.id}/managers/${m.id}`, { method: 'DELETE' }); reload();
                }}>remove</button>}</li>
            ))}
            {!managers.length && <li className="muted">No managers assigned.</li>}
          </ul>
          {isOwner && (
            <Form className="form inline" onSubmit={post(`/properties/${p.id}/managers`)}>
              <input type="email" name="email" placeholder="Manager's email" required />
              <button className="btn">Assign manager</button>
            </Form>
          )}
        </Card>
      </div>

      {user.role !== 'admin' && units.length > 0 && (
        <Card title="Record a tenancy">
          <p className="hint">The tenant must have an account. The tenancy stays <em>self-reported</em> until the tenant confirms it.</p>
          <Form className="form grid" onSubmit={post(`/properties/${p.id}/tenancies`)}>
            <label>Unit <select name="unit_id" required>{units.map((u) => <option key={u.id} value={u.id}>{u.label} ({rwf(u.monthly_rent)})</option>)}</select></label>
            <label>Tenant email <input type="email" name="tenant_email" required /></label>
            <label>Start date <input type="date" name="start_date" required /></label>
            <label>End date (optional) <input type="date" name="end_date" /></label>
            <label>Agreed monthly rent (RWF) <input type="number" name="agreed_rent" min="1" required /></label>
            <label>Rent due on day <input type="number" name="due_day" min="1" max="28" defaultValue="5" /></label>
            <label>Grace days <input type="number" name="grace_days" min="0" max="30" defaultValue="3" /></label>
            <button className="btn primary">Record tenancy</button>
          </Form>
        </Card>
      )}

      <Card title="Tenancies">
        <div className="table-wrap"><table>
          <thead><tr><th>Unit</th><th>Tenant</th><th>From</th><th>To</th><th className="num">Rent</th><th>Verification</th><th /></tr></thead>
          <tbody>{tenancies.map((t) => (
            <tr key={t.id}><td>{t.unit_label}</td><td>{t.tenant_name}</td><td>{t.start_date}</td><td>{t.end_date || 'current'}</td>
              <td className="num">{rwf(t.agreed_rent)}</td><td><LevelBadge level={levelOf(t, t.disputed)} /></td>
              <td><Link className="btn small" href={`/tenancies/${t.id}`}>Open</Link></td></tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
