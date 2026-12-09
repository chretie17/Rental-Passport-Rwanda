'use client';
import { useParams } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { Loading } from '@/components/ui';
import PassportView from '@/components/PassportView';
import { dt } from '@/lib/format';

export default function SharedHistory() {
  const { id } = useParams();
  const { data, error } = useData(`/shared/history/${id}`);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Rental passport: {data.subject.full_name}</h1>
      <div className="flash warn">Shared by the tenant for: “{data.consent.purpose}”. Access expires {dt(data.consent.expires_at)} and this view is logged.
        The passport shows verified facts to support your own decision; it does not approve or reject anyone.</div>
      <PassportView subject={data.subject} history={data.history} />
    </>
  );
}
