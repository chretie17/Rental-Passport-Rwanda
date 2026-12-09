'use client';
import { GitCommitVertical } from 'lucide-react';
import { dt } from '@/lib/format';

// The append-only ledger for one record: every version, who made it and why.
export default function VersionHistory({ versions }) {
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6">
      {versions.map((v) => (
        <li key={v.id} className="relative">
          <span className="absolute top-0.5 -left-[33px] grid size-5 place-items-center rounded-full bg-white ring-2 ring-brand-200"><GitCommitVertical className="size-3 text-brand-600" /></span>
          <p className="text-sm"><span className="font-semibold">v{v.version}</span> · {v.reason}{v.dispute_id ? ` (dispute #${v.dispute_id})` : ''}</p>
          <p className="text-xs text-slate-500">{v.actor_name || 'System'} · {dt(v.created_iso)}</p>
          <p className="font-mono text-[11px] text-slate-400">{v.hash.slice(0, 24)}…</p>
        </li>
      ))}
    </ol>
  );
}
