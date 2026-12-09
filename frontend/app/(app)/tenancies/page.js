'use client';
import { useMemo, useState } from 'react';
import { Plus, Search, KeyRound } from 'lucide-react';
import { useAuth, useData } from '@/components/Providers';
import { Button, Card, EmptyState, LevelBadge, PageHeader, PageLoading, Table, Tabs } from '@/components/ui';
import { dt, levelOf, rwf } from '@/lib/format';

export default function Tenancies() {
  const { user } = useAuth();
  const { data, error } = useData('/tenancies');
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const rows = useMemo(() => (data?.tenancies || []).filter((t) => {
    const current = !t.end_date || t.end_date >= today;
    if (tab === 'current' && !current) return false;
    if (tab === 'past' && current) return false;
    if (tab === 'unverified' && (t.confirmed_by || t.evidence_verified)) return false;
    if (tab === 'disputed' && !t.disputed) return false;
    return !q || `${t.property_name} ${t.unit_label} ${t.tenant_name} ${t.district}`.toLowerCase().includes(q.toLowerCase());
  }), [data, tab, q, today]);
  if (!data) return <PageLoading error={error} />;
  const n = (f) => data.tenancies.filter(f).length;
  return (
    <>
      <PageHeader title="Tenancies" description="Every tenancy you are part of or manage, with its verification level."
        actions={user.role === 'tenant' && <Button href="/tenancies/claim" icon={Plus}>Add a tenancy</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[['all', 'All', data.tenancies.length], ['current', 'Current', n((t) => !t.end_date || t.end_date >= today)], ['past', 'Past', n((t) => t.end_date && t.end_date < today)], ['unverified', 'Unverified', n((t) => !t.confirmed_by && !t.evidence_verified)], ['disputed', 'Disputed', n((t) => t.disputed)]]} />
      <Card flush>
        <div className="border-b border-slate-100 p-4"><div className="relative max-w-md"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search property, unit or tenant" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
        {rows.length ? (
          <Table>
            <thead><tr><th>Property</th><th>Tenant</th><th>Period</th><th className="num">Rent</th><th>Verification</th><th /></tr></thead>
            <tbody>{rows.map((t) => (
              <tr key={t.id}>
                <td><p className="font-medium">{t.property_name} · {t.unit_label}</p><p className="text-xs text-slate-500">{t.district}</p></td>
                <td>{t.tenant_name}</td>
                <td className="text-slate-600">{dt(t.start_date)} – {t.end_date ? dt(t.end_date) : 'present'}</td>
                <td className="num">{rwf(t.agreed_rent)}</td>
                <td><LevelBadge level={levelOf(t, t.disputed)} /></td>
                <td className="text-right"><Button size="sm" variant="secondary" href={`/tenancies/${t.id}`}>Open</Button></td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={KeyRound} title="No tenancies here">Nothing matches this filter.</EmptyState>}
      </Card>
    </>
  );
}
