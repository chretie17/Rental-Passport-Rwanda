'use client';
import Link from 'next/link';
import {
  ShieldCheck, Users, Share2, Scale, BarChart3, Landmark, ArrowRight, CheckCircle2, Fingerprint, Lock, FileCheck2,
  KeyRound, Eye, Check, AlertTriangle, Building2, IdCard, Sparkles,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { Button } from '@/components/ui';
import { useAuth } from '@/components/Providers';

const FEATURES = [
  [FileCheck2, 'Two-party verification', 'A record entered by a landlord only counts once the tenant confirms it, and the other way round. Evidence reviewed by an independent reviewer also counts.'],
  [Share2, 'Tenant-controlled sharing', 'Tenants decide who sees their history, for what purpose and for how long. Access can be withdrawn instantly.'],
  [Scale, 'Fair dispute process', 'Wrong records are disputed, reviewed and corrected as a new version. Disputed months never count against anyone.'],
  [BarChart3, 'Property performance', 'Owners see occupancy, rent charged versus received, collection and on-time rates for every property and month.'],
  [Landmark, 'Authorized lender summaries', 'Banks and microfinance institutions receive aggregate rental-income summaries, with the verified share shown and no tenant data.'],
  [Fingerprint, 'Tamper-evident history', 'Every version of every record is chained with SHA-256. Any change to the past is detected immediately.'],
];

const STEPS = [
  [Building2, 'Record', 'Owners register properties, units and tenancies. Rent months are generated automatically from the agreed terms.'],
  [CheckCircle2, 'Verify', 'Payments are confirmed by the other party or backed by mobile-money and bank evidence.'],
  [Share2, 'Share', 'The tenant grants a landlord or lender time-limited access to their verified passport.'],
  [Scale, 'Correct', 'Any party can dispute a record. A reviewer decides and the full history stays auditable.'],
];

function PassportPreview() {
  const months = ['good', 'good', 'good', 'warn', 'good', 'good', 'good', 'good', 'good', 'good', 'good', 'good'];
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-gold-400/30 via-brand-400/20 to-transparent blur-2xl" />
      <div className="relative rounded-3xl border border-white/10 bg-white p-6 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-semibold text-white">AU</span>
            <div><p className="font-semibold">Alice Uwimana</p><p className="text-xs text-slate-500">Rental passport · 2 tenancies · 30 months</p></div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/15"><ShieldCheck className="size-3.5" />Verified</span>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[['96.7%', 'On time'], ['28/30', 'Months verified'], ['0', 'Unpaid']].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-semibold tabular-nums">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
          ))}
        </div>
        <p className="mt-6 mb-2 text-xs font-medium text-slate-500">Last 12 months</p>
        <div className="grid grid-cols-12 gap-1">
          {months.map((t, i) => (
            <div key={i} className={`grid h-8 place-items-center rounded-md ${t === 'good' ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-amber-950'}`}>
              {t === 'good' ? <Check className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between rounded-xl border border-dashed border-slate-200 p-3 text-xs">
          <span className="flex items-center gap-2 text-slate-600"><Eye className="size-4 text-brand-600" />Shared with Nyamirambo Court · 14 days</span>
          <span className="font-medium text-rose-600">Withdraw</span>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const home = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : null;
  return (
    <div className="bg-white">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <Logo light />
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#who" className="hover:text-white">Who it serves</a>
            <a href="#security" className="hover:text-white">Security</a>
          </nav>
          <div className="flex items-center gap-2">
            {home ? <Button href={home} variant="gold" icon={ArrowRight}>Open dashboard</Button> : (
              <>
                <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Sign in</Link>
                <Button href="/register" variant="gold">Get started</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-ink-900 via-ink-950 to-[#1b0f3d] pt-36 pb-28 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[36rem] rounded-full bg-brand-600/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 size-[30rem] rounded-full bg-violet-600/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-gold-300"><Sparkles className="size-3.5" />Fintech for Rwanda&apos;s rental market</span>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">Your rental history, <span className="text-brand-gradient">verified</span>.</h1>
            <p className="mt-6 max-w-xl text-lg text-slate-300">Rental Passport replaces informal references with records confirmed by both tenant and landlord. Tenants control who sees them; owners see how their properties perform; lenders get authorized, evidence-based summaries.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button href={home || '/register'} variant="gold" size="lg" icon={ArrowRight}>{home ? 'Open dashboard' : 'Create your passport'}</Button>
              <Button href="/login" size="lg" className="!bg-none !bg-white/10 !text-white !shadow-none ring-1 ring-white/15 hover:!bg-white/15">Try the demo</Button>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
              {['Consent-based access', 'Disputes reviewed fairly', 'Facts, not hidden scores'].map((t) => <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-gold-400" />{t}</li>)}
            </ul>
          </div>
          <PassportPreview />
        </div>
      </section>

      <section className="border-b border-slate-100 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-10 md:grid-cols-4">
          {[['2 parties', 'confirm every verified record'], ['≤ 90 days', 'maximum sharing period'], ['SHA-256', 'hash-chained record ledger'], ['0', 'opaque tenant scores']].map(([v, l]) => (
            <div key={l}><p className="text-2xl font-semibold text-brand-600">{v}</p><p className="text-sm text-slate-500">{l}</p></div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-600">Features</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">One trusted record, many fair decisions</h2>
          <p className="mt-4 text-lg text-slate-600">The same verified data supports tenant screening, property monitoring and loan assessment, each with its own permission.</p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title} className="group rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-900/5">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="size-5" /></span>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <p className="text-sm font-semibold text-brand-600">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">From a signed lease to a trusted passport</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-4">
            {STEPS.map(([Icon, title, text], i) => (
              <li key={title} className="relative rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200">
                <span className="text-xs font-semibold text-slate-400">Step {i + 1}</span>
                <span className="mt-3 grid size-10 place-items-center rounded-full bg-brand-gradient text-white shadow-md shadow-brand-600/30"><Icon className="size-5" /></span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="who" className="mx-auto max-w-7xl px-6 py-24">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Built for everyone in the rental decision</h2>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {[
            [IdCard, 'Tenants', ['A portable, verified rental history', 'Share with a landlord in one step', 'See every view of your data', 'Dispute anything that is wrong']],
            [Building2, 'Owners & managers', ['Occupancy and income by property', 'Collection and on-time rates by month', 'Review applicants with their consent', 'Agree payment arrangements on record']],
            [Landmark, 'Banks & microfinance', ['Owner-authorized income summaries', 'Verified share of income shown', 'No tenant personal data', 'Supports your own due diligence']],
          ].map(([Icon, title, points]) => (
            <div key={title} className="rounded-2xl border border-slate-200 p-8">
              <Icon className="size-7 text-brand-600" />
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">{points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand-600" />{p}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section id="security" className="bg-gradient-to-br from-ink-900 to-ink-950 py-24 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-gold-400">Security & data protection</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Sensitive data, handled responsibly</h2>
            <p className="mt-4 text-lg text-slate-300">Rental and payment histories are personal and financial information. The platform is designed around consent, least privilege and a complete audit trail.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[[Lock, 'Encrypted identity data', 'National IDs are encrypted with AES-256-GCM and only ever shown masked.'], [KeyRound, 'Role-based access', 'Every record is checked against who is asking. No one can reach another user\'s data.'], [FileCheck2, 'Complete audit trail', 'Sign-ins, views of shared data and every change are logged, append-only.'], [Fingerprint, 'Tamper detection', 'A hash chain over every record version proves the history was not altered.']].map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className="size-5 text-gold-400" /><p className="mt-3 font-semibold">{t}</p><p className="mt-1 text-sm text-slate-400">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-brand-600 via-brand-700 to-violet-700 p-10 shadow-xl shadow-brand-900/20 text-white md:flex-row md:items-center">
          <div><h2 className="text-2xl font-semibold sm:text-3xl">Ready to see it in action?</h2><p className="mt-2 text-brand-100">Sign in with a demo account and explore every role.</p></div>
          <Button href={home || '/login'} variant="gold" size="lg" icon={ArrowRight}>{home ? 'Open dashboard' : 'Explore the demo'}</Button>
        </div>
      </section>

      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-10 text-sm text-slate-500 md:flex-row md:items-center">
          <Logo />
          <p>Final-year project prototype in collaboration with CONTEXT LTD, Kigali. All demo data is simulated.</p>
        </div>
      </footer>
    </div>
  );
}

