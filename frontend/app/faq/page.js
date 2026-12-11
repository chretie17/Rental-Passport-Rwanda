'use client';
import Link from 'next/link';
import PublicLayout, { PublicHero } from '@/components/public/PublicLayout';

const GROUPS = [
  ['For tenants', [
    ['Does Rental Passport give me a score?', 'No. Your passport lists facts: each month, whether rent was paid on time, late, partly or not at all, and how that was confirmed. There is no hidden number deciding things about you.'],
    ['What if my landlord isn’t on Rental Passport?', 'You can add a past tenancy yourself. It stays marked as self-reported until your landlord confirms it, or until a reviewer accepts evidence you upload, such as a lease or mobile-money messages.'],
    ['Who can see my history?', 'Nobody, unless you share it. Each share is for one person, for a reason you give, for up to 90 days. You can stop sharing whenever you like, and you can see every time your record was opened.'],
    ['I paid late once because of school fees. Will that follow me forever?', 'If you and your landlord agreed a later date beforehand, record the arrangement. Paying by the agreed date then counts as on time. Otherwise the month shows as late, alongside all the months you paid on time.'],
  ]],
  ['For landlords and managers', [
    ['Why should I confirm my tenants’ payments?', 'Confirmed records protect you too: they settle what was paid without argument, show lenders that your rental income is real, and help good tenants find you.'],
    ['Can I see an applicant’s history?', 'Yes, if they share it with you. When a tenant shows interest in one of your listed homes, they can share their passport with you for 14 days in the same step.'],
    ['How do I list a vacant home?', 'Open the building under Properties and choose “List publicly” next to a vacant unit. Add a short description. It appears on the Homes page straight away, and you can take it down any time.'],
  ]],
  ['For banks and microfinance institutions', [
    ['What does a lender actually see?', 'With the owner’s permission: rent charged and received per building, occupancy, on-time rates and how much of the income is confirmed by tenants. No tenant names, phone numbers or ID numbers.'],
    ['Is this a credit bureau?', 'No. It is a record that owners and tenants control. It supports your own checks; it doesn’t replace them.'],
  ]],
  ['Trust and safety', [
    ['What if a record is wrong?', 'Either side can raise a dispute and say what the right figure is. While it is open, that month doesn’t count either way. An independent reviewer decides, and any correction is added as a new version, never overwriting the old one.'],
    ['How is my data protected?', 'Passwords are stored as one-way hashes, national ID numbers are encrypted, and every view of shared data is logged. The record history is chained so that any change to the past can be detected.'],
    ['Is this live?', 'Not yet. This is a prototype for a final-year project. All the people and homes you see are made up.'],
  ]],
];

export default function FAQ() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="Questions & answers" title="The things people usually ask us.">
        Can&rsquo;t find your question? <Link href="/contact" className="font-medium text-ink-900 underline decoration-brand-400 underline-offset-4">Send it to us</Link> and we&rsquo;ll answer.
      </PublicHero>
      <div className="mx-auto max-w-4xl px-6 py-12">
        {GROUPS.map(([title, items]) => (
          <section key={title} className="mt-10 first:mt-0">
            <h2 className="text-sm font-semibold tracking-[0.14em] text-brand-600 uppercase" style={{ fontFamily: 'var(--font-sans)' }}>{title}</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {items.map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-xl text-ink-900">{q}<span className="text-2xl leading-none font-light text-brand-600 transition group-open:rotate-45">+</span></summary>
                  <p className="mt-3 max-w-3xl leading-relaxed text-stone-600">{a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PublicLayout>
  );
}
