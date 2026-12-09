'use client';
import { useRouter } from 'next/navigation';
import { Plus, Info } from 'lucide-react';
import { useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Card, Field, Form, PageHeader, PageLoading } from '@/components/ui';

export default function Claim() {
  const { data, error } = useData('/units');
  const router = useRouter();
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Tenant" title="Add a tenancy to my history" description="Add a past or current tenancy. It shows as self-reported until it is verified." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Form submitLabel="Add tenancy" submitIcon={Plus} onSubmit={async (v) => { const r = await api('/tenancies/claim', { method: 'POST', body: v }); router.push(`/tenancies/${r.id}`); return r; }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Property and unit" className="sm:col-span-2">
                <select name="unit_id" className="input" required>
                  {data.units.map((u) => <option key={u.id} value={u.id}>{u.district} · {u.property_name} · {u.label}</option>)}
                </select>
              </Field>
              <Field label="Start date"><input type="date" name="start_date" className="input" required /></Field>
              <Field label="End date" hint="Leave empty if you still live there"><input type="date" name="end_date" className="input" /></Field>
              <Field label="Agreed monthly rent (RWF)"><input type="number" name="agreed_rent" min="1" className="input" required /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Due day"><input type="number" name="due_day" min="1" max="28" defaultValue="5" className="input" /></Field>
                <Field label="Grace days"><input type="number" name="grace_days" min="0" max="30" defaultValue="3" className="input" /></Field>
              </div>
            </div>
          </Form>
        </Card>
        <Card title="How it gets verified">
          <ol className="space-y-4 text-sm text-slate-600">
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">1</span>The landlord or manager is notified and asked to confirm it.</li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">2</span>If they are not on the platform, upload your signed lease as evidence on the tenancy page.</li>
            <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">3</span>A reviewer checks it. Once accepted it counts as verified.</li>
          </ol>
          <p className="mt-5 flex gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><Info className="size-4 shrink-0" />A record you enter yourself can never be confirmed by you.</p>
        </Card>
      </div>
    </>
  );
}
