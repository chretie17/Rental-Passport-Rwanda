'use client';
import { Inbox, Clock, ArrowRight, UserRound, Building2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Button, Card, EmptyState, PageHeader, PageLoading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Shared() {
  const { data, error } = useData('/shared');
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader title="Shared with me" description="Records people have authorized you to see. Access is time-limited and every view is logged and visible to them." />
      {data.consents.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.consents.map((c) => {
          const history = c.scope === 'tenant_history';
          const Icon = history ? UserRound : Building2;
          return (
            <Card key={c.id}>
              <div className="flex items-start gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span>
                <div className="min-w-0"><p className="font-semibold">{c.subject_name}</p><p className="text-sm text-slate-500">{history ? 'Rental history' : 'Portfolio summary'}</p></div>
              </div>
              <p className="mt-4 text-sm text-slate-600">{c.purpose}</p>
              <p className="mt-2 flex items-center gap-1 text-xs text-slate-400"><Clock className="size-3" />Until {dt(c.expires_at)}</p>
              <Button className="mt-4 w-full" href={`/shared/${history ? 'history' : 'portfolio'}/${c.subject_id}`}>Open<ArrowRight className="size-4" /></Button>
            </Card>
          );
        })}</div>
      ) : <Card><EmptyState icon={Inbox} title="Nothing shared with you">When a tenant or owner authorizes you, their record appears here.</EmptyState></Card>}
    </>
  );
}
