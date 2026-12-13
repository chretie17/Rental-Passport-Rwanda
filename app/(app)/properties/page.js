'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Plus, MapPin, DoorOpen, BarChart3 } from 'lucide-react';
import { useAuth, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import Imigongo from '@/components/Imigongo';
import { Button, Card, EmptyState, Field, Form, Modal, PageHeader, PageLoading, Progress } from '@/components/ui';

export default function Properties() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, error } = useData('/properties');
  const { data: meta } = useData('/meta/districts');
  const [open, setOpen] = useState(false);
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader title="Properties" description={user.role === 'admin' ? 'All properties on the platform.' : 'Properties you own or manage.'}
        actions={user.role === 'owner' && <Button icon={Plus} onClick={() => setOpen(true)}>Add property</Button>} />
      {data.properties.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.properties.map((p) => {
            const occ = p.unit_count ? p.occupied / p.unit_count : 0;
            return (
              <div key={p.id} className="card group overflow-hidden transition hover:-transtone-y-0.5 hover:shadow-lg hover:shadow-stone-900/5">
                <div className="relative h-24">
                  <Imigongo variant="diamond" className="block h-24 w-full opacity-60" />
                  <span className="absolute bottom-0 left-5 grid size-12 translate-y-1/2 place-items-center rounded-full border border-line bg-white text-brand-700 shadow-xs"><Building2 className="size-5" /></span>
                </div>
                <div className="p-5 pt-9">
                  <Link href={`/properties/${p.id}`} className="font-display text-lg font-medium hover:text-brand-700">{p.name}</Link>
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-stone-500"><MapPin className="size-3.5" />{p.district}{p.sector ? `, ${p.sector}` : ''}</p>
                  {user.role !== 'owner' && <p className="mt-0.5 text-xs text-stone-400">Owner: {p.owner_name}</p>}
                  <div className="mt-4 flex items-center justify-between text-sm"><span className="flex items-center gap-1.5 text-stone-600"><DoorOpen className="size-4" />{p.occupied} of {p.unit_count} {p.unit_count === 1 ? "unit" : "units"} let</span><span className="font-semibold tabular-nums">{Math.round(occ * 100)}%</span></div>
                  <div className="mt-2"><Progress value={occ} /></div>
                  <div className="mt-5 flex gap-2">
                    <Button size="sm" href={`/properties/${p.id}`} className="flex-1">Manage</Button>
                    <Button size="sm" variant="secondary" href={`/reports/property/${p.id}`} icon={BarChart3}>Report</Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : <Card><EmptyState icon={Building2} title="No properties yet" action={user.role === 'owner' && <Button icon={Plus} onClick={() => setOpen(true)}>Add your first property</Button>}>Add a property, then its units and tenancies.</EmptyState></Card>}

      <Modal open={open} onClose={() => setOpen(false)} title="Add a property">
        <Form submitLabel="Add property" submitIcon={Plus} onSubmit={async (v) => { const r = await api('/properties', { method: 'POST', body: v }); router.push(`/properties/${r.id}`); return { message: 'Property added.' }; }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Property name" className="sm:col-span-2"><input name="name" required maxLength={120} className="input" placeholder="e.g. Kacyiru Heights" /></Field>
            <Field label="District"><select name="district" required className="input">{(meta?.districts || []).map((d) => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Sector"><input name="sector" maxLength={80} className="input" /></Field>
            <Field label="Address" className="sm:col-span-2"><input name="address" maxLength={200} className="input" placeholder="e.g. KG 7 Ave" /></Field>
          </div>
        </Form>
      </Modal>
    </>
  );
}
