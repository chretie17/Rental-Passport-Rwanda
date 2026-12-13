'use client';
import { FileCheck2, FileText, Check, X, Scale, ExternalLink } from 'lucide-react';
import { useAction, useAuth, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Badge, Button, Card, EmptyState, PageHeader, PageLoading, StatCard, Table } from '@/components/ui';
import { ago, dt } from '@/lib/format';

export default function Review() {
  const { user } = useAuth();
  const { data, error, reload } = useData('/review');
  const action = useAction();
  if (!data) return <PageLoading error={error} />;
  const reviewer = user.role === 'reviewer';
  const decide = async (e, decision) => {
    if (await action(() => api(`/evidence/${e.id}/review`, { method: 'POST', body: { decision } }),
      decision === 'rejected' ? { confirm: { title: 'Reject this evidence?', message: 'The uploader will be notified.', danger: true, confirmLabel: 'Reject' } } : {})) reload();
  };
  return (
    <>
      <PageHeader title="Review queue" description="Check uploaded receipts and contracts, and decide open disputes. Accepted evidence raises a record's verification level." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Evidence pending" value={data.evidence.length} icon={FileCheck2} />
        <StatCard label="Open disputes" value={data.disputes.length} icon={Scale} tone="violet" />
      </div>
      <Card title="Evidence to check" flush>
        {data.evidence.length ? (
          <ul className="divide-y divide-stone-100">{data.evidence.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <span className="grid size-11 place-items-center rounded-xl bg-stone-100 text-stone-500"><FileText className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <a href={`/api/evidence/${e.id}/file`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-medium hover:text-brand-700">{e.original_name}<ExternalLink className="size-3.5" /></a>
                <p className="text-sm text-stone-500"><span className="capitalize">{e.entity_type}</span> at {e.tenancy?.property_name} · unit {e.tenancy?.unit_label} · tenant {e.tenancy?.tenant_name}</p>
                <p className="text-xs text-stone-400">Uploaded by {e.uploader} {ago(e.created_at)} · {Math.ceil(e.size_bytes / 1024)} KB{e.description ? ` · “${e.description}”` : ''}</p>
              </div>
              <Button size="sm" variant="secondary" href={`/tenancies/${e.tenancy?.id}`}>Context</Button>
              {reviewer && <><Button size="sm" variant="danger-outline" icon={X} onClick={() => decide(e, 'rejected')}>Reject</Button><Button size="sm" icon={Check} onClick={() => decide(e, 'accepted')}>Accept</Button></>}
            </li>
          ))}</ul>
        ) : <EmptyState icon={FileCheck2} title="Queue is clear">No evidence waiting for review.</EmptyState>}
      </Card>
      <Card className="mt-6" title="Open disputes" flush>
        {data.disputes.length ? (
          <Table>
            <thead><tr><th>#</th><th>Record</th><th>Raised by</th><th>Reason</th><th>Opened</th><th /></tr></thead>
            <tbody>{data.disputes.map((d) => (
              <tr key={d.id}><td className="tabular-nums text-stone-500">{d.id}</td><td className="capitalize">{d.entity_type} #{d.entity_id}</td><td>{d.raised_by_name}</td>
                <td className="max-w-sm truncate text-stone-600">{d.reason}</td><td>{dt(d.created_at)}</td>
                <td className="text-right"><Button size="sm" href={`/disputes/${d.id}`}>{reviewer ? 'Decide' : 'Open'}</Button></td></tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={Scale} title="No open disputes" />}
      </Card>
    </>
  );
}
