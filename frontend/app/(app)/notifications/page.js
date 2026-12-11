'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useAuth, useData } from '@/components/Providers';
import { Card, EmptyState, PageHeader, PageLoading } from '@/components/ui';
import { ago } from '@/lib/format';

export default function Notifications() {
  const { data, error } = useData('/notifications');
  const { refresh } = useAuth();
  useEffect(() => { if (data) refresh().catch(() => {}); }, [data, refresh]);
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader title="Notifications" description="Confirmations, disputes, evidence decisions and access to your data." />
      <Card flush>
        {data.items.length ? (
          <ul className="divide-y divide-stone-100">{data.items.map((n) => (
            <li key={n.id}>
              <Link href={n.link || '#'} className="flex gap-4 px-5 py-4 hover:bg-stone-50">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? 'bg-stone-200' : 'bg-brand-500'}`} />
                <div className="min-w-0 flex-1"><p className="text-sm text-stone-800">{n.message}</p><p className="mt-0.5 text-xs text-stone-400">{ago(n.created_at)}</p></div>
              </Link>
            </li>
          ))}</ul>
        ) : <EmptyState icon={Bell} title="You're all caught up" />}
      </Card>
    </>
  );
}
