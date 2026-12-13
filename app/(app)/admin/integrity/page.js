'use client';
import { ShieldCheck, ShieldAlert, RefreshCw, Link2 } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, Button, Card, PageHeader, PageLoading, Table } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Integrity() {
  const { data, error, reload, loading } = useData('/admin/integrity');
  if (!data) return <PageLoading error={error} />;
  const { result } = data;
  return (
    <>
      <PageHeader eyebrow="Security" title="Record integrity" description="Each version of a tenancy or payment stores the SHA-256 hash of the version before it. Altering any past entry breaks the chain from that point."
        actions={<Button variant="secondary" icon={RefreshCw} loading={loading} onClick={reload}>Verify again</Button>} />
      <div className={`flex items-start gap-4 rounded-2xl border p-6 ${result.ok ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
        <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${result.ok ? 'bg-emerald-600' : 'bg-rose-600'} text-white`}>{result.ok ? <ShieldCheck className="size-6" /> : <ShieldAlert className="size-6" />}</span>
        <div>
          <p className={`text-lg font-semibold ${result.ok ? 'text-emerald-900' : 'text-rose-900'}`}>{result.ok ? 'Ledger intact' : 'Tampering detected'}</p>
          <p className={`text-sm ${result.ok ? 'text-emerald-800' : 'text-rose-800'}`}>{result.ok ? `All ${result.checked.toLocaleString('en-US')} record versions match their hash chain.` : `The chain breaks at ledger entry #${result.brokenAt}. Records from that point cannot be trusted until investigated.`}</p>
          <p className="mt-2 text-xs text-stone-500">Updates and deletes on the ledger are also blocked by a database trigger.</p>
        </div>
      </div>
      <Card className="mt-6" title="Latest ledger entries" flush>
        <Table>
          <thead><tr><th>#</th><th>Record</th><th>Version</th><th>Reason</th><th>By</th><th>When</th><th>Hash chain</th></tr></thead>
          <tbody>{data.recent.map((v) => (
            <tr key={v.id}>
              <td className="font-mono text-xs">{v.id}</td>
              <td className="capitalize">{v.entity_type} #{v.entity_id}</td>
              <td><Badge tone="brand">v{v.version}</Badge></td>
              <td>{v.reason}{v.dispute_id && <Badge tone="violet" className="ml-1">dispute #{v.dispute_id}</Badge>}</td>
              <td>{v.actor_name || '—'}</td>
              <td className="text-xs text-stone-500">{dt(v.created_iso)}</td>
              <td className="font-mono text-[11px] text-stone-500"><span className="flex items-center gap-1"><Link2 className="size-3" />{v.prev_hash.slice(0, 10)}… → {v.hash.slice(0, 10)}…</span></td>
            </tr>
          ))}</tbody>
        </Table>
      </Card>
    </>
  );
}
