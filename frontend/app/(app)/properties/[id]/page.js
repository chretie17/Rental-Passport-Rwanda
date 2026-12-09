'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { DoorOpen, Plus, UserPlus, KeyRound, BarChart3, Trash2, MapPin, Users } from 'lucide-react';
import { useAction, useAuth, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Avatar, Badge, Button, Card, EmptyState, Field, Form, LevelBadge, Modal, PageHeader, PageLoading, Table } from '@/components/ui';
import { dt, levelOf, rwf } from '@/lib/format';

export default function PropertyPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, reload } = useData(`/properties/${id}`);
  const action = useAction();
  const [modal, setModal] = useState(null);
  if (!data) return <PageLoading error={error} />;
  const { property: p, units, managers, tenancies, isOwner } = data;
  const submit = (path) => async (v) => { const r = await api(path, { method: 'POST', body: v }); setModal(null); await reload(); return r; };
  const canRecord = user.role !== 'admin' && units.length > 0;

  return (
    <>
      <PageHeader eyebrow="Property" title={p.name}
        description={<span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{p.district}{p.sector ? `, ${p.sector}` : ''}{p.address ? ` · ${p.address}` : ''} · Owner: {p.owner_name}</span>}
        actions={<>
          <Button variant="secondary" href={`/reports/property/${p.id}`} icon={BarChart3}>Performance</Button>
          <Button variant="secondary" icon={DoorOpen} onClick={() => setModal('unit')}>Add unit</Button>
          {canRecord && <Button icon={KeyRound} onClick={() => setModal('tenancy')}>Record tenancy</Button>}
        </>} />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`Units (${units.length})`} flush>
          {units.length ? (
            <Table>
              <thead><tr><th>Unit</th><th className="num">Bedrooms</th><th className="num">Listed rent</th><th>Current tenant</th></tr></thead>
              <tbody>{units.map((u) => (
                <tr key={u.id}><td className="font-medium">{u.label}</td><td className="num">{u.bedrooms}</td><td className="num">{rwf(u.monthly_rent)}</td>
                  <td>{u.current_tenant ? <span className="flex items-center gap-2"><Avatar name={u.current_tenant} size="sm" />{u.current_tenant}</span> : <Badge tone="warn">Vacant</Badge>}</td></tr>
              ))}</tbody>
            </Table>
          ) : <EmptyState icon={DoorOpen} title="No units yet" action={<Button icon={Plus} onClick={() => setModal('unit')}>Add unit</Button>} />}
        </Card>
        <Card title="Managers" actions={isOwner && <Button size="sm" variant="ghost" icon={UserPlus} onClick={() => setModal('manager')}>Assign</Button>}>
          {managers.length ? (
            <ul className="space-y-3">{managers.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <Avatar name={m.full_name} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.full_name}</p><p className="truncate text-xs text-slate-500">{m.email}</p></div>
                {isOwner && <button className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove manager"
                  onClick={async () => { if (await action(() => api(`/properties/${p.id}/managers/${m.id}`, { method: 'DELETE' }), { confirm: { title: `Remove ${m.full_name}?`, message: 'They will lose access to this property.', danger: true, confirmLabel: 'Remove' }, success: 'Manager removed.' })) reload(); }}><Trash2 className="size-4" /></button>}
              </li>
            ))}</ul>
          ) : <EmptyState icon={Users} title="No managers">{isOwner ? 'Assign a property manager to help run this property.' : ''}</EmptyState>}
        </Card>
      </div>

      <Card className="mt-6" title={`Tenancies (${tenancies.length})`} flush>
        {tenancies.length ? (
          <Table>
            <thead><tr><th>Unit</th><th>Tenant</th><th>Period</th><th className="num">Rent</th><th>Verification</th><th /></tr></thead>
            <tbody>{tenancies.map((t) => (
              <tr key={t.id}><td className="font-medium">{t.unit_label}</td><td>{t.tenant_name}</td>
                <td className="text-slate-600">{dt(t.start_date)} – {t.end_date ? dt(t.end_date) : 'present'}</td><td className="num">{rwf(t.agreed_rent)}</td>
                <td><LevelBadge level={levelOf(t, t.disputed)} /></td><td className="text-right"><Button size="sm" variant="secondary" href={`/tenancies/${t.id}`}>Open</Button></td></tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={KeyRound} title="No tenancies recorded" />}
      </Card>

      <Modal open={modal === 'unit'} onClose={() => setModal(null)} title="Add a unit">
        <Form submitLabel="Add unit" submitIcon={Plus} onSubmit={submit(`/properties/${p.id}/units`)}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Label"><input name="label" required maxLength={40} className="input" placeholder="A3" /></Field>
            <Field label="Bedrooms"><input name="bedrooms" type="number" min="0" max="20" defaultValue="1" className="input" /></Field>
            <Field label="Monthly rent (RWF)"><input name="monthly_rent" type="number" min="1" required className="input" /></Field>
          </div>
        </Form>
      </Modal>
      <Modal open={modal === 'manager'} onClose={() => setModal(null)} title="Assign a manager" description="The person must already have a property manager account.">
        <Form submitLabel="Assign" submitIcon={UserPlus} onSubmit={submit(`/properties/${p.id}/managers`)}>
          <Field label="Manager's email"><input type="email" name="email" required className="input" /></Field>
        </Form>
      </Modal>
      <Modal wide open={modal === 'tenancy'} onClose={() => setModal(null)} title="Record a tenancy" description="The tenant must have an account. The tenancy stays self-reported until the tenant confirms it.">
        <Form submitLabel="Record tenancy" submitIcon={KeyRound} onSubmit={submit(`/properties/${p.id}/tenancies`)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Unit"><select name="unit_id" required className="input">{units.map((u) => <option key={u.id} value={u.id}>{u.label} · {rwf(u.monthly_rent)}{u.current_tenant ? ' (occupied)' : ''}</option>)}</select></Field>
            <Field label="Tenant's email"><input type="email" name="tenant_email" required className="input" /></Field>
            <Field label="Start date"><input type="date" name="start_date" required className="input" /></Field>
            <Field label="End date" hint="Optional"><input type="date" name="end_date" className="input" /></Field>
            <Field label="Agreed monthly rent (RWF)"><input type="number" name="agreed_rent" min="1" required className="input" /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Due day"><input type="number" name="due_day" min="1" max="28" defaultValue="5" className="input" /></Field>
              <Field label="Grace days"><input type="number" name="grace_days" min="0" max="30" defaultValue="3" className="input" /></Field>
            </div>
          </div>
        </Form>
      </Modal>
    </>
  );
}
