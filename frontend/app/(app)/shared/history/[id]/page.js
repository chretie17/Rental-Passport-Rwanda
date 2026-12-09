'use client';
import { useParams } from 'next/navigation';
import { Clock } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, PageHeader, PageLoading } from '@/components/ui';
import PassportView from '@/components/PassportView';
import { dt } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

export default function SharedHistory() {
  const { id } = useParams();
  const { data, error } = useData(`/shared/history/${id}`);
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Shared rental passport" title={data.subject.full_name} description={`Purpose: ${data.consent.purpose}`}
        actions={<><PrintButton /><Badge tone="brand"><Clock className="size-3" />Access until {dt(data.consent.expires_at)}</Badge></>} />
      <PassportView history={data.history} />
    </>
  );
}
