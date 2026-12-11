'use client';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ShieldCheck, Lock, Eye, MessageCircle, KeyRound, FileText } from 'lucide-react';
import PublicLayout, { useHome } from '@/components/public/PublicLayout';
import ListingCard from '@/components/public/ListingCard';
import Imigongo from '@/components/Imigongo';
import { Button } from '@/components/ui';
import { useData } from '@/components/Providers';
import { pct, rwf } from '@/lib/format';

function PassportBooklet() {
  const months = ['ok', 'ok', 'ok', 'late', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'];
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-2xl bg-paper-2" />
      <div className="relative -rotate-1 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_30px_60px_-30px_rgba(31,27,23,0.35)]">
        <Imigongo className="block h-3 w-full" />
        <div className="p-7">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.22em] text-brand-600 uppercase">Rental passport</p>
              <p className="mt-2 font-display text-2xl text-ink-900">Alice Uwimana</p>
              <p className="text-sm text-stone-500">2 homes · 31 months of rent</p>
            </div>
            <div className="grid size-20 rotate-[-12deg] place-items-center rounded-full border-2 border-dashed border-brand-500 text-center text-[10px] leading-tight font-bold tracking-wider text-brand-600 uppercase">
              Confirmed<br />both sides
            </div>
          </div>
          <dl className="mt-7 grid grid-cols-3 border-y border-line py-4 text-center">
            {[['97%', 'paid on time'], ['28', 'months verified'], ['0', 'unpaid']].map(([v, l]) => (
              <div key={l}><dt className="font-display text-2xl text-ink-900">{v}</dt><dd className="text-xs text-stone-500">{l}</dd></div>
            ))}
          </dl>
          <p className="mt-5 text-xs text-stone-500">The last twelve months</p>
          <div className="mt-2 grid grid-cols-12 gap-1">
            {months.map((m, i) => <span key={i} className={`h-6 rounded-sm ${m === 'ok' ? 'bg-emerald-600/85' : 'bg-gold-400'}`} title={m === 'ok' ? 'On time' : 'A few days late'} />)}
          </div>
          <p className="mt-5 flex items-center justify-between rounded-lg bg-paper px-3 py-2.5 text-xs text-stone-600">
            <span className="flex items-center gap-2"><Eye className="size-3.5 text-brand-600" />Shared with a landlord until 23 Dec</span>
            <span className="font-medium text-brand-700">Stop sharing</span>
          </p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ['Your landlord records the tenancy', 'The home, the rent you agreed and the day it is due. Each month’s rent appears on its own.'],
  ['You both confirm what happened', 'When rent is paid, one of you records it and the other confirms. A receipt or mobile-money message works too.'],
  ['You decide who sees it', 'Applying for a new place or a loan? Share your record with that one person, for as long as you choose.'],
  ['Mistakes get fixed, fairly', 'If something is wrong, raise it. An independent reviewer decides, and the old version is kept, never erased.'],
];

const FAQ = [
  ['Is there a score that judges me?', 'No. Your passport shows plain facts: which months were paid on time, late or not at all, and how each one was confirmed. People reading it make their own judgement.'],
  ['Can my landlord write anything they like about me?', 'No. A record only counts as verified once you confirm it or a reviewer checks evidence. If you disagree, you can dispute it, and that month is left out until it is decided.'],
  ['Who can see my history?', 'Only people you share it with, for the time you choose, up to 90 days. You can stop sharing at any moment, and you can see every time someone looked.'],
];

export default function Landing() {
  const home = useHome();
  const { data: listings } = useData('/public/listings');
  const { data: stats } = useData('/public/stats');
  return (
    <PublicLayout>
      {/* Opening */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pt-16 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-brand-600 uppercase">For tenants, landlords and lenders in Rwanda</p>
          <h1 className="mt-5 text-[44px] leading-[1.04] font-normal text-ink-900 sm:text-6xl">
            Paid your rent on time? <span className="text-accent-serif">Now you can prove it.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600">
            Rental Passport turns the rent you pay into a record that you and your landlord both confirm. Take it with you
            to your next home or to your bank, and show it only to the people you choose.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href={home || '/register'} size="lg" icon={ArrowRight}>{home ? 'Go to my dashboard' : 'Start my passport'}</Button>
            <Button href="/homes" size="lg" variant="secondary">Browse homes to rent</Button>
          </div>
          <p className="mt-6 text-sm text-stone-500">Want a look first? <Link href="/login" className="font-medium text-ink-900 underline decoration-brand-400 underline-offset-4 hover:decoration-brand-600">Sign in with a demo account</Link>.</p>
        </div>
        <PassportBooklet />
      </section>

      {/* Why */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1fr_1.2fr]">
          <h2 className="text-3xl leading-tight font-normal text-ink-900 sm:text-4xl">Most of Kigali rents. Almost none of it counts for anything.</h2>
          <div className="space-y-5 text-[17px] leading-relaxed text-stone-600">
            <p>A family can pay rent faithfully for years and still arrive at a new landlord with nothing but a phone number for a reference. Banks see the same gap: a good tenant and a risky one look identical on paper.</p>
            <p>Landlords have their own worries: did the last tenant really pay, and how are my buildings actually doing? Rental Passport gives everyone the same honest record, confirmed by both sides, shared only with permission.</p>
          </div>
        </div>
      </section>

      {/* How */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-3xl font-normal text-ink-900 sm:text-4xl">How it works, in four steps</h2>
          <Link href="/how-it-works" className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">The longer version <ArrowUpRight className="size-4" /></Link>
        </div>
        <ol className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-2">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-6">
              <span className="font-display text-5xl leading-none font-light text-brand-500">{i + 1}</span>
              <div className="border-t border-line pt-4">
                <h3 className="text-xl font-medium text-ink-900">{title}</h3>
                <p className="mt-2 leading-relaxed text-stone-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Homes */}
      <section className="bg-paper-2/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-normal text-ink-900 sm:text-4xl">Homes available now</h2>
              <p className="mt-2 text-stone-600">Listed by landlords on Rental Passport. Show interest and share your record in one step.</p>
            </div>
            <Button href="/homes" variant="secondary" icon={ArrowRight}>See all homes</Button>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(listings?.listings || []).slice(0, 3).map((l) => <ListingCard key={l.id} l={l} />)}
            {listings && !listings.listings.length && <p className="text-stone-500">No homes are listed right now. Check back soon.</p>}
          </div>
        </div>
      </section>

      {/* Who */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className="max-w-2xl text-3xl font-normal text-ink-900 sm:text-4xl">One record, three people who benefit</h2>
        <div className="mt-12 grid gap-10 lg:grid-cols-3">
          {[
            ['If you rent', ['A history that moves with you', 'Share it with a landlord in a minute', 'See exactly who looked, and when', 'Challenge anything that is wrong']],
            ['If you own or manage homes', ['Rent, occupancy and late payments per building', 'Know what was paid, without arguments', 'Check an applicant, with their consent', 'List vacant units for free']],
            ['If you lend', ['Rental income confirmed by both sides', 'The verified share shown clearly', 'No tenant names or personal details', 'Only with the owner’s permission']],
          ].map(([title, points]) => (
            <div key={title} className="border-t-2 border-ink-900 pt-5">
              <h3 className="text-xl font-medium text-ink-900">{title}</h3>
              <ul className="mt-5 space-y-3 text-[15px] text-stone-600">
                {points.map((p) => <li key={p} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-brand-600" />{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Market */}
      {stats?.market && (
        <section className="border-y border-line bg-white">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-normal text-ink-900 sm:text-4xl">The rental market, in the open</h2>
                <p className="mt-2 max-w-xl text-stone-600">Totals across every home on the platform over the last twelve months. Never anyone&rsquo;s personal record.</p>
              </div>
              <Button href="/market" variant="secondary" icon={ArrowRight}>Explore the numbers</Button>
            </div>
            <dl className="mt-12 grid grid-cols-2 gap-8 lg:grid-cols-4">
              {[
                [pct(stats.market.onTimeRate, 0), 'of rent paid on time'],
                [pct(stats.market.occupancyRate, 0), 'of homes occupied'],
                [stats.counts.confirmed_tenancies, 'tenancies confirmed by both sides'],
                [stats.byBedrooms.find((b) => b.bedrooms === 2) ? rwf(stats.byBedrooms.find((b) => b.bedrooms === 2).avg_rent) : stats.counts.units, stats.byBedrooms.find((b) => b.bedrooms === 2) ? 'average rent, two bedrooms' : 'homes on the platform'],
              ].map(([v, l]) => (
                <div key={l} className="border-l-2 border-brand-500 pl-5"><dt className="font-display text-4xl text-ink-900 tabular-nums">{v}</dt><dd className="mt-1 text-sm text-stone-600">{l}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* Privacy */}
      <section className="bg-ink-900 text-paper">
        <Imigongo variant="diamond" className="block h-10 w-full" dark />
        <div className="mx-auto grid max-w-6xl gap-14 px-6 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-normal sm:text-4xl">Your record is yours. We built it that way on purpose.</h2>
            <p className="mt-5 text-lg leading-relaxed text-stone-400">Rent and payment history is personal and financial information. Here is what that means in practice.</p>
          </div>
          <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {[
              [KeyRound, 'Nobody looks without your say-so', 'Each share names one person, a reason and an end date.'],
              [Eye, 'You see every visit', 'Every time someone opens your record, it shows up in your history.'],
              [Lock, 'Your ID number is locked away', 'National IDs are encrypted and only shown partly hidden.'],
              [FileText, 'The past can’t be rewritten', 'Each change is stored as a new version, linked to the one before it.'],
            ].map(([Icon, t, d]) => (
              <li key={t}><Icon className="size-5 text-gold-400" /><p className="mt-3 font-medium text-paper">{t}</p><p className="mt-1 text-sm leading-relaxed text-stone-400">{d}</p></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="text-3xl font-normal text-ink-900 sm:text-4xl">Fair questions</h2>
            <p className="mt-3 text-stone-600">More answers on the <Link href="/faq" className="font-medium text-ink-900 underline decoration-brand-400 underline-offset-4">questions page</Link>, or <Link href="/contact" className="font-medium text-ink-900 underline decoration-brand-400 underline-offset-4">ask us directly</Link>.</p>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl text-ink-900">{q}<span className="text-2xl font-light text-brand-600 transition group-open:rotate-45">+</span></summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-stone-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-white px-8 py-14 text-center sm:px-16">
          <ShieldCheck className="mx-auto size-8 text-brand-600" />
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-normal text-ink-900 sm:text-4xl">Start keeping the record you&rsquo;ve already earned.</h2>
          <p className="mx-auto mt-3 max-w-lg text-stone-600">It takes a couple of minutes to sign up. An administrator confirms your identity, and then you&rsquo;re ready.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button href={home || '/register'} size="lg">{home ? 'Go to my dashboard' : 'Create an account'}</Button>
            <Button href="/contact" size="lg" variant="secondary"><MessageCircle className="size-4" />Talk to us</Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
