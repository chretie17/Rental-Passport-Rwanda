'use client';
import { useData } from '@/components/AuthProvider';
import { Loading } from '@/components/ui';
import LenderSummaryView from '@/components/LenderSummaryView';

export default function LenderPreview() {
  const { data, error } = useData('/reports/lender-preview');
  if (!data) return <Loading error={error} />;
  return (<><h1>Lender summary preview</h1><p className="muted">This is exactly what a lender you authorize will see.</p><LenderSummaryView data={data} /></>);
}
