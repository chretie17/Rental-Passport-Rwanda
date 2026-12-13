import Link from 'next/link';
import { MapPin, ShieldCheck } from 'lucide-react';
import Imigongo from '../Imigongo';
import { rwf, ago } from '@/lib/format';

export const rooms = (n) => (n === 0 ? 'Studio' : `${n} bedroom${n > 1 ? 's' : ''}`);

export default function ListingCard({ l }) {
  return (
    <Link href={`/homes/${l.id}`} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_30px_-18px_rgba(31,27,23,0.35)]">
      <div className="relative">
        <Imigongo variant="diamond" className="block h-28 w-full opacity-[0.55] transition group-hover:opacity-70" />
        <span className="absolute bottom-3 left-4 rounded-md bg-white/95 px-2 py-1 font-display text-[15px] text-ink-900 shadow-xs">{rooms(l.bedrooms)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-display text-xl text-ink-900">{l.property_name} <span className="text-stone-400">·</span> {l.label}</p>
        <p className="mt-1 flex items-center gap-1 text-sm text-stone-600"><MapPin className="size-3.5" />{l.sector ? `${l.sector}, ` : ''}{l.district}</p>
        {l.listing_note && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">{l.listing_note}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p><span className="font-display text-2xl text-ink-900 tabular-nums">{rwf(l.monthly_rent)}</span><span className="text-sm text-stone-500"> / month</span></p>
          {l.confirmed_tenancies > 0 && <span className="flex items-center gap-1 text-xs text-emerald-700" title="Tenancies in this building confirmed by both tenant and landlord"><ShieldCheck className="size-3.5" />{l.confirmed_tenancies} confirmed</span>}
        </div>
        {l.listed_at && <p className="mt-2 text-xs text-stone-400">Listed {ago(l.listed_at)}</p>}
      </div>
    </Link>
  );
}
