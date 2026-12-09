'use client';
import Link from 'next/link';
import { useData } from '@/components/AuthProvider';
import { Loading } from '@/components/ui';
import PassportView from '@/components/PassportView';

export default function MyPassport() {
  const { data, error } = useData('/history');
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>My rental passport</h1>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <Link className="btn primary" href="/consents">Share it</Link>
        <Link className="btn" href="/tenancies/claim">Add a past tenancy</Link>
      </div>
      <PassportView subject={data.subject} history={data.history} linkTenancies />
    </>
  );
}
