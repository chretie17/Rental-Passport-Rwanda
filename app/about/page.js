'use client';
import PublicLayout, { PublicHero, Prose } from '@/components/public/PublicLayout';
import Imigongo from '@/components/Imigongo';

export default function About() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="About" title="Why we are building Rental Passport.">
        A final-year Financial Technology project, developed with CONTEXT LTD in Kigali.
      </PublicHero>
      <Prose>
        <p>Renting is how most people in Kigali live, yet the rent they pay leaves almost no trace. Agreements are often verbal, receipts get lost, and a good tenant moving house starts from zero. Landlords, in turn, take each new tenant on trust, and banks have little to go on when a tenant or a landlord asks for credit.</p>
        <p>Rental Passport tests a simple answer: keep a record of rent that <strong>both sides confirm</strong>, let the tenant <strong>own and share</strong> it, and give landlords and lenders an honest picture without exposing anyone&rsquo;s private details.</p>
        <h2>What we care about</h2>
        <h3>Facts, not scores</h3>
        <p>We don&rsquo;t reduce a person to a number. The passport shows what happened each month and how it was confirmed, and leaves the judgement to the person reading it.</p>
        <h3>Consent first</h3>
        <p>Nothing is shared without the tenant&rsquo;s or owner&rsquo;s permission, and every view is recorded. The design follows the spirit of Rwanda&rsquo;s law on the protection of personal data and privacy (Law No. 058/2021).</p>
        <h3>Fairness when things go wrong</h3>
        <p>Records can be disputed and are reviewed by someone independent. Corrections never erase the past; they are added as new versions.</p>
        <h2>The name and the pattern</h2>
        <p>The zigzags and diamonds you see around the site come from <strong>imigongo</strong>, the geometric relief art of eastern Rwanda, traditionally made in black, white and red earth. We chose it because it is local, made by hand, and built from simple repeating shapes, a little like a record built month by month.</p>
      </Prose>
      <div className="mx-auto max-w-3xl px-6"><Imigongo variant="diamond" className="block h-14 w-full rounded-lg" /></div>
      <Prose>
        <h2>Where the project stands</h2>
        <p>This is a working prototype. Every person, home and payment on it is made up, so please don&rsquo;t enter real personal information. Some questions are still open with our partners: who reviews disputes and how fast, which evidence should count, and how sharing with lenders fits the National Bank of Rwanda&rsquo;s credit-information rules.</p>
        <p>If you&rsquo;re a landlord, a tenant, a lender or a researcher and want to help shape it, <a href="/contact">we&rsquo;d love to hear from you</a>.</p>
      </Prose>
    </PublicLayout>
  );
}
