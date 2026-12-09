'use client';
import { useState } from 'react';
import { Scale } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, Button, Card, EmptyState, PageHeader, PageLoading, Table, Tabs } from '@/components/ui';
import { dt } from '@/lib/format';

const DISPUTE_TONE = { open: ['Open', 'violet'], upheld: ['Upheld', 'good'], rejected: ['Rejected', 'neutral'] };

export default function Disputes() {
  const { data, error } = useData('/disputes');
  const [tab, setTab] = useState('open');
  if (!data) return <PageLoading error={error} />;
  const list = data.disputes.filter((d) => tab === 'all' || (tab === 'open' ? d.status === 'open' : d.status !== 'open'));
  return (
    <>
      <PageHeader title="Disputes" description="A disputed record is excluded from performance figures until an independent reviewer decides. Corrections are kept as new versions, never overwritten." />
      <Tabs value={tab} onChange={setTab} tabs={[['open', 'Open', data.disputes.filter((d) => d.status === 'open').length], ['closed', 'Decided'], ['all', 'All', data.disputes.length]]} />
      <Card flush>
        {list.length ? (
          <Table>
            <thead><tr><th>#</th><th>Record</th><th>Raised by</th><th>Reason</th><th>Opened</th><th>Status</th><th /></tr></thead>
            <tbody>{list.map((d) => {
              const [l, t] = DISPUTE_TONE[d.status];
              return (
                <tr key={d.id}><td className="text-slate-500 tabular-nums">{d.id}</td><td className="capitalize">{d.entity_type} #{d.entity_id}</td><td>{d.raised_by_name}</td>
                  <td className="max-w-sm truncate text-slate-600">{d.reason}</td><td>{dt(d.created_at)}</td><td><Badge tone={t} dot>{l}</Badge></td>
                  <td className="text-right"><Button size="sm" variant="secondary" href={`/disputes/${d.id}`}>Open</Button></td></tr>
              );
            })}</tbody>
          </Table>
        ) : <EmptyState icon={Scale} title="No disputes here" />}
      </Card>
    </>
  );
}
