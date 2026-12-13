'use client';
import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, Home } from 'lucide-react';
import PublicLayout, { PublicHero } from '@/components/public/PublicLayout';
import ListingCard from '@/components/public/ListingCard';
import { useData } from '@/components/Providers';
import { Skeleton } from '@/components/ui';

function Homes() {
  const q = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const qs = q.toString();
  const { data, error } = useData(`/public/listings${qs ? `?${qs}` : ''}`);
  const { data: all } = useData('/public/listings');
  const set = (key, value) => {
    const next = new URLSearchParams(q);
    if (value) next.set(key, value); else next.delete(key);
    router.replace(`${pathname}${next.toString() ? `?${next}` : ''}`, { scroll: false });
  };
  return (
    <>
      <PublicHero eyebrow="Homes to rent" title="Find your next home, and bring your good record with you.">
        Every home here is listed by a landlord who uses Rental Passport. When something catches your eye, tell the landlord you&rsquo;re
        interested. If you like, they can see your rental passport for two weeks.
      </PublicHero>
      <section className="mx-auto max-w-6xl px-6 pt-8">
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-white p-4">
          <label className="min-w-40 flex-1"><span className="label">Where</span>
            <select className="input" value={q.get('district') || ''} onChange={(e) => set('district', e.target.value)}>
              <option value="">Anywhere</option>{(all?.districts || []).map((d) => <option key={d}>{d}</option>)}
            </select></label>
          <label className="min-w-36 flex-1"><span className="label">Size</span>
            <select className="input" value={q.get('bedrooms') || ''} onChange={(e) => set('bedrooms', e.target.value)}>
              <option value="">Any size</option><option value="0">Studio</option><option value="1">1 bedroom</option><option value="2">2 bedrooms</option><option value="3">3 or more</option>
            </select></label>
          <label className="min-w-40 flex-1"><span className="label">Most I can pay a month</span>
            <select className="input" value={q.get('max_rent') || ''} onChange={(e) => set('max_rent', e.target.value)}>
              <option value="">No limit</option>{[100000, 150000, 200000, 250000, 350000].map((v) => <option key={v} value={v}>RWF {v.toLocaleString('en-US')}</option>)}
            </select></label>
          {qs && <button onClick={() => router.replace(pathname, { scroll: false })} className="h-10 rounded-lg px-3 text-sm font-medium text-brand-700 hover:bg-brand-50">Clear</button>}
        </div>
        <p className="mt-6 text-sm text-stone-500">{data ? `${data.listings.length} home${data.listings.length === 1 ? '' : 's'} available` : ' '}</p>
        {error && <p className="mt-6 text-rose-700">{error}</p>}
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {!data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}
          {data?.listings.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
        {data && !data.listings.length && (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-stone-300 px-6 py-16 text-center">
            {qs ? <Search className="size-6 text-stone-400" /> : <Home className="size-6 text-stone-400" />}
            <p className="mt-3 font-display text-xl text-ink-900">{qs ? 'Nothing matches those choices' : 'No homes listed right now'}</p>
            <p className="mt-1 text-sm text-stone-500">{qs ? 'Try a wider area or a higher budget.' : 'Landlords add homes all the time. Please check back soon.'}</p>
          </div>
        )}
      </section>
    </>
  );
}

export default function Page() { return <PublicLayout><Suspense><Homes /></Suspense></PublicLayout>; }
