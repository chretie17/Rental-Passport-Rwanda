'use client';
import { useParams } from 'next/navigation';
import { Clock } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, PageHeader, PageLoading } from '@/components/ui';
import LenderSummaryView from '@/components/LenderSummaryView';
import { dt } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

export default function SharedPortfolio() {
  const { id } = useParams();
  const { data, error } = useData(`/shared/portfolio/${id}`);
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Authorized lender summary" title={data.owner.full_name} description={`Purpose: ${data.consent.purpose}`}
        actions={<><PrintButton /><Badge tone="brand"><Clock className="size-3" />Access until {dt(data.consent.expires_at)}</Badge></>} />
      <LenderSummaryView data={data} />
    </>
  );
}
