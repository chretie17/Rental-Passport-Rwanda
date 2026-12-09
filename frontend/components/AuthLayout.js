import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import Logo from './Logo';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-ink-900 via-ink-950 to-[#1b0f3d] p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="pointer-events-none absolute -bottom-32 -left-32 size-[30rem] rounded-full bg-brand-600/35 blur-3xl" />
        <div className="pointer-events-none absolute -top-24 right-0 size-80 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="relative"><Logo light /></div>
        <div className="relative mt-auto max-w-md">
          <ShieldCheck className="size-10 text-gold-400" />
          <p className="mt-6 text-4xl leading-tight font-semibold tracking-tight">Trusted rental records, <span className="text-brand-gradient">shared only with your permission.</span></p>
          <ul className="mt-8 space-y-3 text-slate-300">
            {['Confirmed by both tenant and landlord', 'Time-limited, revocable sharing', 'Fair, reviewed dispute process'].map((t) => (
              <li key={t} className="flex items-center gap-3"><CheckCircle2 className="size-5 text-gold-400" />{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-slate-500">Prototype in collaboration with CONTEXT LTD · Simulated data only</p>
      </div>
      <div className="flex flex-col px-6 py-10 sm:px-12">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
