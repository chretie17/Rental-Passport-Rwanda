'use client';
import PublicLayout, { PublicHero, Prose } from '@/components/public/PublicLayout';

export default function Privacy() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="Privacy" title="How we handle your information.">
        Written in plain language. Last updated December 2026. This prototype holds only made-up data; this page describes how a live service would work.
      </PublicHero>
      <Prose>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Your account:</strong> name, email, phone number, the role you chose, and your national ID number for identity confirmation.</li>
          <li><strong>Rental records:</strong> tenancies, rent due, payments, arrangements, disputes and any evidence you upload.</li>
          <li><strong>Activity:</strong> sign-ins and every time someone views shared data, so you can see who looked.</li>
        </ul>
        <h2>How we use it</h2>
        <p>To show you and the other party to a tenancy the record you share, to confirm identities, to resolve disputes, and to produce the anonymous market totals on the Rental market page. We don&rsquo;t sell your data, and we don&rsquo;t use it to build a score about you.</p>
        <h2>Who can see it</h2>
        <ul>
          <li>You, and the landlord or tenant on the same tenancy, can see that tenancy.</li>
          <li>Anyone else only sees your history if you share it, for the time you set (up to 90 days).</li>
          <li>Lenders see only property-level totals, and only with the owner&rsquo;s permission. Never tenant names or contact details.</li>
          <li>Reviewers see the records and evidence involved in a dispute or evidence check. Administrators can see account details to confirm identities.</li>
        </ul>
        <h2>How we protect it</h2>
        <p>Passwords are stored as one-way hashes. National ID numbers are encrypted and shown only partly hidden. Connections are encrypted. Records are kept as an append-only history so changes can&rsquo;t be hidden.</p>
        <h2>Your choices and rights</h2>
        <p>You can see and correct your profile, stop any share at any time, dispute records you believe are wrong, and ask us for a copy of your data or for your account to be closed. These rights follow Rwanda&rsquo;s Law No. 058/2021 on the protection of personal data and privacy.</p>
        <h2>Questions</h2>
        <p>Write to us through the <a href="/contact">contact page</a>.</p>
      </Prose>
    </PublicLayout>
  );
}
