'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, MapPin, ShieldCheck, Check, Send } from 'lucide-react';
import PublicLayout from '@/components/public/PublicLayout';
import { rooms } from '@/components/public/ListingCard';
import Imigongo from '@/components/Imigongo';
import { useAuth, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Button, Form, Skeleton } from '@/components/ui';
import { ago, rwf } from '@/lib/format';

function Interest({ listing, interested, reload }) {
  const { user } = useAuth();
  const next = encodeURIComponent(`/homes/${listing.id}`);
  if (!user) {
    return (
      <>
        <p className="font-display text-xl text-ink-900">Interested in this home?</p>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">Sign in as a tenant to let the landlord know. You can share your rental passport at the same time, so they can see you&rsquo;re a reliable tenant.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button href={`/login?next=${next}`}>Sign in to continue</Button>
          <Button href="/register" variant="secondary">I&rsquo;m new here</Button>
        </div>
      </>
    );
  }
  if (user.role !== 'tenant') {
    return <><p className="font-display text-xl text-ink-900">Viewing as {user.role}</p><p className="mt-2 text-sm text-stone-600">Only tenant accounts can show interest in a home.</p></>;
  }
  if (interested) {
    return (
      <>
        <span className="grid size-10 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Check className="size-5" /></span>
        <p className="mt-3 font-display text-xl text-ink-900">The landlord knows you&rsquo;re interested</p>
        <p className="mt-2 text-sm text-stone-600">You&rsquo;ll get a notification when they reply. Your sharing is listed under <Link href="/consents" className="font-medium text-brand-700 underline underline-offset-2">Sharing &amp; privacy</Link>.</p>
      </>
    );
  }
  if (user.identity_status !== 'confirmed') {
    return <><p className="font-display text-xl text-ink-900">Almost there</p><p className="mt-2 text-sm text-stone-600">An administrator still needs to confirm your identity. Once that&rsquo;s done you can contact landlords from here.</p></>;
  }
  return (
    <>
      <p className="font-display text-xl text-ink-900">Tell the landlord you&rsquo;re interested</p>
      <Form className="mt-4" submitLabel="Send" submitIcon={Send} onSubmit={async (v) => {
        const r = await api(`/public/listings/${listing.id}/interest`, { method: 'POST', body: { message: v.message, share: v.share === 'yes' } });
        await reload(); return r;
      }}>
        <label className="block"><span className="label">A short note <span className="font-normal text-stone-400">(optional)</span></span>
          <textarea name="message" rows={3} maxLength={500} className="input" placeholder="Hello, I'd like to visit this weekend. I work nearby and live alone." /></label>
        <label className="mt-4 flex gap-3 rounded-lg border border-line bg-paper p-3 text-sm text-stone-700">
          <input type="checkbox" name="share" value="yes" defaultChecked className="mt-0.5 size-4 rounded border-stone-300 accent-[#a84c28]" />
          <span>Let this landlord see my rental passport for 14 days. <span className="text-stone-500">You can stop sharing any time.</span></span>
        </label>
      </Form>
    </>
  );
}

function HomeDetail() {
  const { id } = useParams();
  const { data, error, reload } = useData(`/public/listings/${id}`);
  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-display text-3xl text-ink-900">This home has been taken</p>
        <p className="mt-3 text-stone-600">It may have been let, or the landlord took it off the list.</p>
        <Button href="/homes" className="mt-8" icon={ArrowLeft}>See other homes</Button>
      </div>
    );
  }
  if (!data) return <div className="mx-auto max-w-6xl px-6 py-16"><Skeleton className="h-96" /></div>;
  const l = data.listing;
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/homes" className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-ink-900"><ArrowLeft className="size-4" />All homes</Link>
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
        <Imigongo variant="diamond" className="block h-40 w-full opacity-60" />
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-brand-600 uppercase">{rooms(l.bedrooms)} · {l.district}</p>
          <h1 className="mt-3 text-4xl font-normal text-ink-900 sm:text-5xl">{l.property_name}, {l.label}</h1>
          <p className="mt-3 flex items-center gap-1.5 text-stone-600"><MapPin className="size-4" />{[l.address, l.sector, l.district].filter(Boolean).join(', ')}</p>
          <p className="mt-8"><span className="font-display text-4xl text-ink-900 tabular-nums">{rwf(l.monthly_rent)}</span><span className="text-stone-500"> per month</span></p>
          {l.listing_note && <p className="mt-8 max-w-2xl text-lg leading-relaxed text-stone-700">{l.listing_note}</p>}
          <dl className="mt-10 grid max-w-xl grid-cols-2 gap-6 border-t border-line pt-6 text-sm">
            <div><dt className="text-stone-500">Size</dt><dd className="mt-1 text-ink-900">{rooms(l.bedrooms)}</dd></div>
            <div><dt className="text-stone-500">Listed</dt><dd className="mt-1 text-ink-900">{l.listed_at ? ago(l.listed_at) : 'Recently'}</dd></div>
            <div className="col-span-2"><dt className="text-stone-500">About this landlord</dt>
              <dd className="mt-1 flex items-start gap-2 text-ink-900"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                {l.confirmed_tenancies > 0 ? `${l.confirmed_tenancies} tenancies in this building were confirmed by both the tenant and the landlord.` : 'New to Rental Passport. No confirmed tenancies in this building yet.'}</dd></div>
          </dl>
        </div>
        <aside className="h-fit rounded-xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <Interest listing={l} interested={data.interested} reload={reload} />
        </aside>
      </div>
    </div>
  );
}

export default function Page() { return <PublicLayout><HomeDetail /></PublicLayout>; }
