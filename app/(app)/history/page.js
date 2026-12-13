'use client';
import { Plus, Share2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Button, PageHeader, PageLoading } from '@/components/ui';
import PassportView from '@/components/PassportView';
import PrintButton from '@/components/PrintButton';

export default function MyPassport() {
  const { data, error } = useData('/history');
  if (!data) return <PageLoading error={error} />;
  return (
    <>
      <PageHeader eyebrow="Tenant" title="My rental passport" description="This is exactly what a landlord or lender sees when you share it with them."
        actions={<><PrintButton /><Button variant="secondary" href="/tenancies/claim" icon={Plus}>Add past tenancy</Button><Button href="/consents" icon={Share2}>Share passport</Button></>} />
      <PassportView history={data.history} link />
    </>
  );
}
