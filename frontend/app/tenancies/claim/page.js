'use client';
import { useRouter } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { Card, Form, Loading } from '@/components/ui';

export default function Claim() {
  const { data, error } = useData('/units');
  const router = useRouter();
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Add a tenancy to my history</h1>
      <Card>
        <p className="muted">Choose the unit you rented. The landlord or manager will be asked to confirm it. If they are not on the
          platform, upload your signed lease as evidence for a reviewer to check. Until then it shows as <em>self-reported</em>.</p>
        <Form className="form grid" onSubmit={async (v) => {
          const r = await api('/tenancies/claim', { method: 'POST', body: v });
          router.push(`/tenancies/${r.id}`);
          return r;
        }}>
          <label>Unit
            <select name="unit_id" required>
              {data.units.map((u) => <option key={u.id} value={u.id}>{u.district} · {u.property_name} · {u.label}</option>)}
            </select>
          </label>
          <label>Start date <input type="date" name="start_date" required /></label>
          <label>End date (empty if current) <input type="date" name="end_date" /></label>
          <label>Agreed monthly rent (RWF) <input type="number" name="agreed_rent" min="1" required /></label>
          <label>Rent due on day <input type="number" name="due_day" min="1" max="28" defaultValue="5" /></label>
          <label>Grace days <input type="number" name="grace_days" min="0" max="30" defaultValue="3" /></label>
          <button className="btn primary">Add tenancy</button>
        </Form>
      </Card>
    </>
  );
}
