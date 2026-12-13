'use client';
import Link from 'next/link';
import { Building2, CheckCircle2, Share2, Scale, BarChart3, Landmark } from 'lucide-react';
import PublicLayout, { PublicHero } from '@/components/public/PublicLayout';
import { Button } from '@/components/ui';

const CHAPTERS = [
  [Building2, 'It starts with the tenancy', [
    'Your landlord or their property manager records the home you rent, the date you moved in, the rent you agreed, and the day of the month it is due. If your landlord isn’t on Rental Passport yet, you can add a past tenancy yourself and ask them to confirm it later.',
    'From those terms, each month’s rent appears on its own line, so nothing has to be typed twice.',
  ]],
  [CheckCircle2, 'Both of you confirm what happened', [
    'When rent is paid, whoever records it, tenant or landlord, the other person is asked to confirm. A record entered by one side only stays marked as “self-reported” until then.',
    'You can also upload a receipt, a bank slip or a mobile-money message. An independent reviewer checks it, and if it holds up the record counts as verified.',
    'A month counts as on time when the full rent arrives by the due date plus a few days’ grace. If you and your landlord agree a later date, for example around school fees, that agreement is recorded too, and paying by it still counts as on time.',
  ]],
  [Share2, 'You choose who sees it', [
    'Your rental passport is private. When you apply for a new home, you can share it with that landlord: you name the person, the reason, and how many days, up to 90.',
    'You can stop sharing at any time, and you can see every time someone opened your record.',
  ]],
  [Scale, 'When something is wrong', [
    'Either side can dispute a record and say what the right figure should be. While the dispute is open, that month doesn’t count for or against anyone.',
    'A reviewer looks at the evidence and decides. A correction is saved as a new version, and the original stays in the history, so nothing quietly disappears.',
  ]],
  [BarChart3, 'For landlords: how your buildings are doing', [
    'Owners and managers see occupancy, rent charged against rent received, and on-time payment for every building and month, plus how much of that income is confirmed by tenants.',
    'Vacant units can be listed on the public Homes page in a click.',
  ]],
  [Landmark, 'For lenders: income you can rely on', [
    'An owner applying for a loan can let a bank or microfinance officer see a summary of their rental income for a set time. The lender sees totals per building and how much is verified, never tenant names or personal details.',
  ]],
];

export default function HowItWorks() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="How it works" title="A simple idea: rent both sides agree on, kept safely.">
        Here is the whole journey, from signing a lease to sharing your record with a new landlord or a bank.
      </PublicHero>
      <div className="mx-auto max-w-4xl px-6 py-14">
        <ol className="space-y-14">
          {CHAPTERS.map(([Icon, title, paras], i) => (
            <li key={title} className="grid gap-6 sm:grid-cols-[72px_1fr]">
              <div className="flex items-center gap-3 sm:block">
                <span className="font-display text-4xl font-light text-brand-500">{String(i + 1).padStart(2, '0')}</span>
                <Icon className="size-5 text-stone-400 sm:mt-3" />
              </div>
              <div className="border-t border-line pt-5">
                <h2 className="text-2xl font-medium text-ink-900">{title}</h2>
                {paras.map((p) => <p key={p} className="mt-3 text-[17px] leading-relaxed text-stone-600">{p}</p>)}
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-16 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-white p-6">
          <p className="flex-1 text-stone-600">Still have questions? Most are answered on the <Link href="/faq" className="font-medium text-ink-900 underline decoration-brand-400 underline-offset-4">questions page</Link>.</p>
          <Button href="/register">Create an account</Button>
        </div>
      </div>
    </PublicLayout>
  );
}
