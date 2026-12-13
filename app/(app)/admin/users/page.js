'use client';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, UserPlus, MoreHorizontal, ShieldCheck, ShieldX, KeyRound, Power, Copy, Users } from 'lucide-react';
import { useAction, useAuth, useData, useToast } from '@/components/Providers';
import { api } from '@/lib/api';
import { Avatar, Badge, Button, Card, EmptyState, Field, Form, Modal, PageHeader, PageLoading, Table, Tabs } from '@/components/ui';
import { ROLE, ago, dt } from '@/lib/format';

function RowMenu({ u, me, run, onTemp }) {
  const [open, setOpen] = useState(false);
  const item = 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-stone-50';
  if (u.id === me.id) return <span className="text-xs text-stone-400">You</span>;
  return (
    <div className="relative inline-block text-left">
      <button onClick={() => setOpen(!open)} onBlur={() => setTimeout(() => setOpen(false), 150)} className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100" aria-label="Actions"><MoreHorizontal className="size-4" /></button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 shadow-xl">
          {u.identity_status !== 'confirmed' && <button className={item} onMouseDown={() => run(`/admin/users/${u.id}/identity`, { status: 'confirmed' })}><ShieldCheck className="size-4 text-emerald-600" />Confirm identity</button>}
          {u.identity_status === 'pending' && <button className={item} onMouseDown={() => run(`/admin/users/${u.id}/identity`, { status: 'rejected' }, { title: `Reject ${u.full_name}'s identity?`, danger: true, confirmLabel: 'Reject' })}><ShieldX className="size-4 text-rose-600" />Reject identity</button>}
          <button className={item} onMouseDown={async () => { const r = await run(`/admin/users/${u.id}/reset-password`, undefined, { title: `Reset password for ${u.full_name}?`, message: 'They will be signed out and must set a new password at next sign-in.', confirmLabel: 'Reset password' }); if (r?.tempPassword) onTemp(u.full_name, r.tempPassword); }}><KeyRound className="size-4 text-stone-500" />Reset password</button>
          <button className={`${item} ${u.active ? 'text-rose-600' : 'text-emerald-700'}`} onMouseDown={() => run(`/admin/users/${u.id}/active`, undefined, u.active ? { title: `Deactivate ${u.full_name}?`, message: 'They will be signed out immediately and cannot sign in until reactivated.', danger: true, confirmLabel: 'Deactivate' } : undefined)}><Power className="size-4" />{u.active ? 'Deactivate account' : 'Activate account'}</button>
        </div>
      )}
    </div>
  );
}

function UsersPage() {
  const params = useSearchParams();
  const { user: me } = useAuth();
  const { data, error, reload } = useData('/admin/users');
  const action = useAction();
  const toast = useToast();
  const [tab, setTab] = useState(params.get('status') || 'all');
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [temp, setTemp] = useState(null);

  const run = async (path, body, confirm) => {
    const r = await action(() => api(path, { method: 'POST', body }), { confirm });
    if (r) reload();
    return r;
  };

  const users = useMemo(() => (data?.users || []).filter((u) => {
    if (tab === 'pending' && u.identity_status !== 'pending') return false;
    if (tab === 'inactive' && u.active) return false;
    if (tab === 'staff' && !['admin', 'reviewer'].includes(u.role)) return false;
    if (role && u.role !== role) return false;
    if (q && !`${u.full_name} ${u.email} ${u.phone || ''} ${u.institution || ''}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [data, tab, role, q]);

  if (!data) return <PageLoading error={error} />;
  const count = (f) => data.users.filter(f).length;

  return (
    <>
      <PageHeader eyebrow="Administration" title="Users & identity" description="Confirm identities after checking the person's national ID document. Only the last four digits are ever displayed."
        actions={<Button icon={UserPlus} onClick={() => setCreating(true)}>Create account</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[['all', 'All', data.users.length], ['pending', 'Pending identity', count((u) => u.identity_status === 'pending')], ['staff', 'Staff', count((u) => ['admin', 'reviewer'].includes(u.role))], ['inactive', 'Deactivated', count((u) => !u.active)]]} />
      <Card flush>
        <div className="flex flex-wrap gap-3 border-b border-stone-100 p-4">
          <div className="relative min-w-60 flex-1"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -transtone-y-1/2 text-stone-400" /><input className="input pl-9" placeholder="Search name, email, phone or institution" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{data.roles.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select>
        </div>
        {users.length ? (
          <Table>
            <thead><tr><th>User</th><th>Role</th><th>National ID</th><th>Identity</th><th>Last sign-in</th><th>Status</th><th /></tr></thead>
            <tbody>{users.map((u) => (
              <tr key={u.id} className={u.active ? '' : 'opacity-60'}>
                <td><div className="flex items-center gap-3"><Avatar name={u.full_name} /><div className="min-w-0"><p className="font-medium">{u.full_name}</p><p className="text-xs text-stone-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>{u.institution && <p className="text-xs text-stone-500">{u.institution}</p>}</div></div></td>
                <td>{u.id === me.id ? ROLE[u.role] : (
                  <select className="rounded-md border border-stone-200 bg-white px-2 py-1 text-xs" value={u.role}
                    onChange={(e) => run(`/admin/users/${u.id}/role`, { role: e.target.value }, { title: `Change ${u.full_name}'s role to ${ROLE[e.target.value]}?`, message: 'They will be signed out so the new permissions apply.', confirmLabel: 'Change role' })}>
                    {data.roles.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
                  </select>
                )}</td>
                <td className="font-mono text-xs">{u.national_id_masked || '—'}</td>
                <td><Badge tone={u.identity_status === 'confirmed' ? 'good' : u.identity_status === 'rejected' ? 'bad' : 'warn'} dot>{u.identity_status}</Badge></td>
                <td className="text-xs text-stone-500">{u.last_login_at ? ago(u.last_login_at) : 'Never'}<br /><span className="text-stone-400">joined {dt(u.created_at)}</span></td>
                <td>{u.active ? <Badge tone="good">Active</Badge> : <Badge>Deactivated</Badge>}{u.must_change_password && <Badge tone="blue" className="ml-1">Temp password</Badge>}</td>
                <td className="text-right"><RowMenu u={u} me={me} run={run} onTemp={(name, pw) => setTemp({ name, pw })} /></td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={Users} title="No users match">Try a different search or filter.</EmptyState>}
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="Create account" description="Use this for staff (reviewers, administrators) or to onboard someone directly. The account is created with a one-time password.">
        <Form submitLabel="Create account" submitIcon={UserPlus} onSubmit={async (v) => {
          const r = await api('/admin/users', { method: 'POST', body: v });
          setCreating(false);
          setTemp({ name: v.full_name, pw: r.tempPassword });
          reload();
          return r;
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2"><input className="input" name="full_name" required maxLength={120} /></Field>
            <Field label="Email"><input className="input" type="email" name="email" required /></Field>
            <Field label="Phone"><input className="input" name="phone" maxLength={30} /></Field>
            <Field label="Role"><select className="input" name="role" defaultValue="reviewer">{data.roles.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select></Field>
            <Field label="Institution" hint="Required for lenders"><input className="input" name="institution" maxLength={120} /></Field>
          </div>
        </Form>
      </Modal>

      <Modal open={!!temp} onClose={() => setTemp(null)} title="One-time password" description={temp ? `Share this securely with ${temp.name}. It is shown only once; they must change it at first sign-in.` : ''}>
        {temp && (
          <div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-lg">
              {temp.pw}
              <Button size="sm" variant="secondary" icon={Copy} onClick={() => { navigator.clipboard?.writeText(temp.pw); toast('success', 'Copied to clipboard.'); }}>Copy</Button>
            </div>
            <div className="mt-5 flex justify-end"><Button onClick={() => setTemp(null)}>Done</Button></div>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function Page() { return <Suspense><UsersPage /></Suspense>; }
