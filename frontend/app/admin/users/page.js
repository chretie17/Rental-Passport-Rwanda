'use client';
import { useAuth, useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Loading } from '@/components/ui';
import { ROLE, dt } from '@/lib/format';

export default function Users() {
  const { user: me } = useAuth();
  const { data, error, reload } = useData('/admin/users');
  if (!data) return <Loading error={error} />;
  const act = async (path, body) => { try { await api(path, { method: 'POST', body }); reload(); } catch (e) { alert(e.message); } };
  return (
    <>
      <h1>Users and identity confirmation</h1>
      <Card>
        <p className="hint">Confirm an identity only after checking the person&apos;s national ID document. Only the last four digits are ever displayed.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Email / phone</th><th>National ID</th><th>Role</th><th>Identity</th><th>Joined</th><th>Account</th></tr></thead>
          <tbody>{data.users.map((u) => (
            <tr key={u.id}>
              <td>{u.full_name}{u.institution && <div className="hint">{u.institution}</div>}</td>
              <td>{u.email}<div className="hint">{u.phone}</div></td>
              <td className="mono">{u.national_id_masked || '—'}</td>
              <td>{u.id === me.id ? ROLE[u.role] : (
                <select value={u.role} onChange={(e) => act(`/admin/users/${u.id}/role`, { role: e.target.value })}>
                  {data.roles.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
                </select>
              )}</td>
              <td><span className={`badge ${u.identity_status === 'confirmed' ? 'good' : u.identity_status === 'rejected' ? 'bad' : 'warn'}`}>{u.identity_status}</span>
                <div className="row" style={{ marginTop: 4 }}>
                  {u.identity_status !== 'confirmed' && <button className="btn small" onClick={() => act(`/admin/users/${u.id}/identity`, { status: 'confirmed' })}>Confirm</button>}
                  {u.identity_status === 'pending' && <button className="btn small danger" onClick={() => act(`/admin/users/${u.id}/identity`, { status: 'rejected' })}>Reject</button>}
                </div></td>
              <td>{dt(u.created_at)}</td>
              <td>{u.id !== me.id && <button className={`btn small ${u.active ? 'danger' : ''}`} onClick={() => act(`/admin/users/${u.id}/active`)}>{u.active ? 'Deactivate' : 'Activate'}</button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </Card>
    </>
  );
}
