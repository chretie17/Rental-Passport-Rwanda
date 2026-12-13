'use client';
import { Mail, MapPin, Clock } from 'lucide-react';
import PublicLayout, { PublicHero } from '@/components/public/PublicLayout';
import { api } from '@/lib/api';
import { Field, Form } from '@/components/ui';

export default function Contact() {
  return (
    <PublicLayout>
      <PublicHero eyebrow="Contact" title="Say hello, ask a question, or tell us what to fix.">
        A real person reads every message.
      </PublicHero>
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-6 sm:p-8">
          <Form submitLabel="Send message" onSubmit={(v) => api('/public/contact', { method: 'POST', body: v })}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name"><input name="name" required maxLength={120} className="input" /></Field>
              <Field label="Email"><input type="email" name="email" required className="input" /></Field>
              <Field label="I am a…" className="sm:col-span-2">
                <select name="topic" className="input" defaultValue="tenant">
                  <option value="tenant">Tenant</option><option value="landlord">Landlord or property manager</option>
                  <option value="lender">Bank or microfinance institution</option><option value="partnership">Partner or researcher</option><option value="other">Something else</option>
                </select>
              </Field>
              <Field label="Message" className="sm:col-span-2"><textarea name="message" required minLength={10} maxLength={2000} rows={6} className="input" /></Field>
            </div>
          </Form>
        </div>
        <ul className="space-y-8 text-stone-600">
          <li className="flex gap-4"><MapPin className="mt-1 size-5 text-brand-600" /><div><p className="font-medium text-ink-900">Kigali, Rwanda</p><p className="text-sm">Built with CONTEXT LTD as a final-year fintech project.</p></div></li>
          <li className="flex gap-4"><Clock className="mt-1 size-5 text-brand-600" /><div><p className="font-medium text-ink-900">We reply within two working days</p><p className="text-sm">Monday to Friday.</p></div></li>
          <li className="flex gap-4"><Mail className="mt-1 size-5 text-brand-600" /><div><p className="font-medium text-ink-900">Already have an account?</p><p className="text-sm">For problems with a record, raising a dispute from the record itself is the fastest route.</p></div></li>
        </ul>
      </div>
    </PublicLayout>
  );
}
