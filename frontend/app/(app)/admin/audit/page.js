'use client';
import { useState } from 'react';
import { Search, ScrollText, Download } from 'lucide-react';
import { useData } from '@/components/Providers';
import { Badge, Button, Card, EmptyState, PageHeader, PageLoading, Table } from '@/components/ui';
import { dt } from '@/lib/format';

const tone = (a) => (a.includes('failed') || a.includes('denied') || a.includes('deactivate') ? 'bad' : a.startsWith('view') || a.startsWith('evidence_view') ? 'blue' : a.startsWith('dispute') ? 'violet' : a.startsWith('login') || a.startsWith('logout') ? 'neutral' : 'brand');

export default function Audit() {
  const [action, setAction] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const { data, error } = useData(`/admin/audit?action=${encodeURIComponent(action)}&q=${encodeURIComponent(query)}`);
  const exportCsv = () => {
    const rows = [['time', 'actor', 'action', 'record', 'subject', 'details', 'ip'], ...data.entries.map((a) => [a.created_at, a.actor_email || '', a.action, a.entity_type ? `${a.entity_type}#${a.entity_id}` : '', a.subject_name || '', a.details || '', a.ip || ''])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'audit-log.csv' }).click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader eyebrow="Administration" title="Audit log" description="Sign-ins, every view of shared data and every change. The log is append-only at the database level."
        actions={data && <Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>} />
      <Card flush>
        <form className="flex flex-wrap gap-3 border-b border-slate-100 p-4" onSubmit={(e) => { e.preventDefault(); setQuery(q); }}>
          <div className="relative min-w-60 flex-1"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search by person or details, then press Enter" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="input w-auto" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {(data?.actions || []).map((a) => <option key={a} value={a}>{a.replaceAll('_', ' ')}</option>)}
          </select>
        </form>
        {!data ? <div className="p-6"><PageLoading error={error} /></div> : data.entries.length ? (
          <Table>
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Record</th><th>Whose data</th><th>Details</th><th>IP</th></tr></thead>
            <tbody>{data.entries.map((a) => (
              <tr key={a.id}>
                <td className="text-xs whitespace-nowrap text-slate-500">{dt(a.created_at)}</td>
                <td>{a.actor_name || <span className="text-slate-400">—</span>}</td>
                <td><Badge tone={tone(a.action)}>{a.action.replaceAll('_', ' ')}</Badge></td>
                <td className="text-xs">{a.entity_type ? `${a.entity_type} #${a.entity_id}` : ''}</td>
                <td className="text-xs">{a.subject_name || ''}</td>
                <td className="max-w-72 truncate font-mono text-xs text-slate-500" title={a.details || ''}>{a.details}</td>
                <td className="font-mono text-xs text-slate-400">{a.ip}</td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <EmptyState icon={ScrollText} title="No entries match" />}
      </Card>
    </>
  );
}
