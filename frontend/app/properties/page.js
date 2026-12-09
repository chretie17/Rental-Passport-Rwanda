'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, Loading } from '@/components/ui';

export default function Properties() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, error } = useData('/properties');
  const { data: meta } = useData('/meta/districts');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Properties</h1>
      <Card>
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Location</th><th>Owner</th><th className="num">Units</th><th className="num">Occupied today</th><th /></tr></thead>
          <tbody>
            {data.properties.map((p) => (
              <tr key={p.id}><td>{p.name}</td><td>{p.district}{p.sector ? `, ${p.sector}` : ''}</td><td>{p.owner_name}</td>
                <td className="num">{p.unit_count}</td><td className="num">{p.occupied}</td>
                <td className="row"><Link className="btn small" href={`/properties/${p.id}`}>Open</Link><Link className="btn small" href={`/reports/property/${p.id}`}>Report</Link></td></tr>
            ))}
            {!data.properties.length && <tr><td colSpan={6} className="muted">No properties yet.</td></tr>}
          </tbody>
        </table></div>
      </Card>
      {user.role === 'owner' && meta && (
        <Card title="Add a property">
          <Form className="form grid" onSubmit={async (v) => { const r = await api('/properties', { method: 'POST', body: v }); router.push(`/properties/${r.id}`); return r; }}>
            <label>Name <input name="name" required maxLength={120} /></label>
            <label>District <select name="district" required>{meta.districts.map((d) => <option key={d}>{d}</option>)}</select></label>
            <label>Sector <input name="sector" maxLength={80} /></label>
            <label>Address <input name="address" maxLength={200} /></label>
            <button className="btn primary">Add property</button>
          </Form>
        </Card>
      )}
    </>
  );
}
