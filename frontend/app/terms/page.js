'use client';
import PublicLayout, { PublicHero, Prose } from '@/components/public/PublicLayout';

export default function Terms() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="Terms of use" title="The ground rules.">
        Short and readable. Last updated December 2026.
      </PublicHero>
      <Prose>
        <h2>This is a prototype</h2>
        <p>Rental Passport is a student project, offered for demonstration and research. It is not a regulated financial service. Please use made-up information only.</p>
        <h2>Be honest</h2>
        <p>Only record tenancies and payments that really happened, and only confirm records you know to be true. Uploading forged evidence or recording false payments will get an account closed.</p>
        <h2>Respect other people&rsquo;s records</h2>
        <p>If someone shares their rental passport with you, use it only for the purpose they gave, and don&rsquo;t copy or pass it on. Access ends automatically when the share expires.</p>
        <h2>Disputes</h2>
        <p>Reviewer decisions are made in good faith on the evidence available. Corrections are added as new versions; the original record stays in the history.</p>
        <h2>Listings</h2>
        <p>Landlords are responsible for the accuracy of their listings and must only list homes they are entitled to let. We may remove a listing that looks misleading.</p>
        <h2>No guarantees</h2>
        <p>We work hard to keep records accurate and the service available, but we can&rsquo;t promise either. Decisions about renting or lending remain yours.</p>
      </Prose>
    </PublicLayout>
  );
}
