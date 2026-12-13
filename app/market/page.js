'use client';
import { Info } from 'lucide-react';
import PublicLayout, { PublicHero } from '@/components/public/PublicLayout';
import { RateLine } from '@/components/charts';
import { useData } from '@/components/Providers';
import { Skeleton } from '@/components/ui';
import { monthLabel, pct, rwf } from '@/lib/format';

const size = (b) => (b === 0 ? 'Studio' : b >= 3 ? '3+ bedrooms' : `${b} bedroom${b > 1 ? 's' : ''}`);

function Market() {
  const { data: s, error } = useData('/public/stats');
  if (error) return <p className="mx-auto max-w-6xl px-6 py-16 text-rose-700">{error}</p>;
  if (!s) return <div className="mx-auto max-w-6xl space-y-6 px-6 py-16"><Skeleton className="h-28" /><Skeleton className="h-80" /></div>;
  const maxRent = Math.max(...s.byBedrooms.map((b) => b.max_rent), 1);
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
        {[
          [s.counts.units, 'homes on the platform', `${s.counts.properties} buildings`],
          [s.counts.listed, 'available to rent now', 'listed by their landlords'],
          [s.market ? pct(s.market.onTimeRate, 0) : '—', 'of rent paid on time', 'in the last twelve months'],
          [s.market ? pct(s.market.occupancyRate, 0) : '—', 'of homes occupied', 'averaged over the year'],
        ].map(([v, l, h]) => (
          <div key={l} className="border-l-2 border-brand-500 pl-5">
            <dt className="font-display text-4xl text-ink-900 tabular-nums">{v}</dt>
            <dd className="mt-1 text-sm text-ink-900">{l}</dd><dd className="text-xs text-stone-500">{h}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-16 grid gap-8 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-xl font-medium text-ink-900">What rent costs, by size</h2>
          <p className="mt-1 text-sm text-stone-500">The bar runs from the cheapest to the dearest home; the dot is the average.</p>
          <ul className="mt-6 space-y-5">
            {s.byBedrooms.map((b) => (
              <li key={b.bedrooms}>
                <div className="flex items-baseline justify-between text-sm"><span className="font-medium text-ink-900">{size(b.bedrooms)}</span><span className="text-stone-600">average <span className="font-medium text-ink-900">{rwf(b.avg_rent)}</span></span></div>
                <div className="relative mt-2 h-2 rounded-full bg-paper-2">
                  <div className="absolute inset-y-0 rounded-full bg-brand-200" style={{ left: `${(b.min_rent / maxRent) * 100}%`, right: `${100 - (b.max_rent / maxRent) * 100}%` }} />
                  <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-600" style={{ left: `${(b.avg_rent / maxRent) * 100}%` }} title={`Average ${rwf(b.avg_rent)}`} />
                </div>
                <div className="mt-1 flex justify-between text-xs text-stone-500"><span>{rwf(b.min_rent)}</span><span>{b.units} homes</span><span>{rwf(b.max_rent)}</span></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="text-xl font-medium text-ink-900">Rent paid on time, month by month</h2>
          <p className="mt-1 text-sm text-stone-500">Share of each month&rsquo;s rent received in full by the due date plus grace days.</p>
          <div className="mt-4"><RateLine data={s.series.map((m) => ({ period: m.period, value: m.onTimeRate }))} name="On time" /></div>
        </section>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="p-6 pb-2"><h2 className="text-xl font-medium text-ink-900">By district</h2><p className="mt-1 text-sm text-stone-500">Districts appear once at least two buildings and {s.minGroup} homes are on the platform.</p></div>
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>District</th><th className="num">Buildings</th><th className="num">Homes</th><th className="num">Average rent</th><th>Occupied now</th></tr></thead>
            <tbody>
              {s.districts.map((d) => (
                <tr key={d.district}><td className="font-medium">{d.district}</td><td className="num">{d.properties}</td><td className="num">{d.units}</td><td className="num">{rwf(d.avg_rent)}</td>
                  <td className="w-56"><div className="flex items-center gap-3"><div className="h-1.5 flex-1 rounded-full bg-paper-2"><div className="h-full rounded-full bg-ink-900" style={{ width: `${d.occupancy * 100}%` }} /></div><span className="w-10 text-right text-xs tabular-nums">{pct(d.occupancy, 0)}</span></div></td></tr>
              ))}
              {!s.districts.length && <tr><td colSpan={5} className="py-8 text-center text-stone-500">Not enough homes yet to show districts without identifying anyone.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-8 flex max-w-3xl gap-2 text-sm leading-relaxed text-stone-500"><Info className="mt-0.5 size-4 shrink-0" />
        These figures are totals across all homes from {monthLabel(s.range.from, true)} to {monthLabel(s.range.to, true)}, refreshed every few minutes.
        They never include names, and small groups are left out so no single tenant or landlord can be picked out. All data in this prototype is made up.</p>
    </div>
  );
}

export default function Page() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="Rental market" title="What renting in Rwanda looks like, by the numbers.">
        Built from rent that tenants and landlords have recorded on the platform. Useful if you&rsquo;re setting a fair rent, looking for a home, or just curious.
      </PublicHero>
      <Market />
    </PublicLayout>
  );
}
