'use client';
import { useParams } from 'next/navigation';
import { useData } from '@/components/AuthProvider';
import { Loading } from '@/components/ui';
import LenderSummaryView from '@/components/LenderSummaryView';

export default function SharedPortfolio() {
  const { id } = useParams();
  const { data, error } = useData(`/shared/portfolio/${id}`);
  if (!data) return <Loading error={error} />;
  return (<><h1>Lender summary: {data.owner.full_name}</h1><LenderSummaryView data={data} /></>);
}
