'use client';
import { Share2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Button, PageHeader, PageLoading } from '@/components/ui';
import LenderSummaryView from '@/components/LenderSummaryView';
import PrintButton from '@/components/PrintButton';

export default function LenderPreview() {
  const { data, error } = useData('/reports/lender-preview');
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Preview" title="What a lender sees" description="Exactly the summary a bank or microfinance officer receives when you authorize them. No tenant names or personal data are included."
        actions={<><PrintButton /><Button href="/consents" icon={Share2}>Authorize a lender</Button></>} />
      <LenderSummaryView data={data} />
    </>
  );
}
