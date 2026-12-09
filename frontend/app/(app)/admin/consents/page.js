'use client';
import { useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, Card, EmptyState, PageHeader, PageLoading, Table, Tabs } from '@/components/ui';
import { ROLE, dt } from '@/lib/format';

export default function AdminConsents() {
  const { data, error } = useData('/admin/consents');
  const [tab, setTab] = useState('active');
  const rows = useMemo(() => (data?.consents || []).filter((c) => (tab === 'all' ? true : tab === 'active' ? c.active : !c.active)), [data, tab]);
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Administration" title="Consents" description="Every access grant on the platform. Only the data subject can grant or withdraw access; administrators can only observe." />
      <Tabs value={tab} onChange={setTab} tabs={[['active', 'Active', data.consents.filter((c) => c.active).length], ['ended', 'Withdrawn or expired', data.consents.filter((c) => !c.active).length], ['all', 'All', data.consents.length]]} />
      <Card flush>
        {rows.length ? (
          <Table>
            <thead><tr><th>Data subject</th><th>Shared with</th><th>Scope</th><th>Purpose</th><th>Granted</th><th>Expires</th><th>Status</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">{c.subject_name}</td>
                <td>{c.grantee_name}<p className="text-xs text-slate-500">{ROLE[c.grantee_role]}{c.institution ? ` · ${c.institution}` : ''}</p></td>
                <td><Badge tone={c.scope === 'portfolio_summary' ? 'blue' : 'brand'}>{c.scope === 'portfolio_summary' ? 'Portfolio summary' : 'Rental history'}</Badge></td>
                <td className="max-w-64 text-slate-600">{c.purpose}</td>
                <td className="text-xs text-slate-500">{dt(c.created_at)}</td><td className="text-xs text-slate-500">{dt(c.expires_at)}</td>
                <td>{c.active ? <Badge tone="good" dot>Active</Badge> : <Badge>{c.revoked_at ? 'Withdrawn' : 'Expired'}</Badge>}</td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={Share2} title="No consents here" />}
      </Card>
    </>
  );
}
