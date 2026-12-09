'use client';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarRange } from 'lucide-react';

export default function RangePicker({ range }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <form className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs" onSubmit={(e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.currentTarget));
      router.push(`${pathname}?from=${v.from}&to=${v.to}`);
    }}>
      <CalendarRange className="ml-2 size-4 text-slate-400" />
      <input type="month" name="from" defaultValue={range.from} required className="rounded-lg border-0 px-2 py-1 text-sm focus:ring-2 focus:ring-brand-500/20 focus:outline-none" aria-label="From month" />
      <span className="text-slate-400">→</span>
      <input type="month" name="to" defaultValue={range.to} required className="rounded-lg border-0 px-2 py-1 text-sm focus:ring-2 focus:ring-brand-500/20 focus:outline-none" aria-label="To month" />
      <button className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700">Apply</button>
    </form>
  );
}
