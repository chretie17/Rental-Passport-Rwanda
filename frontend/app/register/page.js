'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Form } from '@/components/ui';
import { ROLE } from '@/lib/format';

export default function RegisterPage() {
  return (
    <section className="card narrow">
      <h1>Create account</h1>
      <Form onSubmit={(v) => api('/auth/register', { method: 'POST', body: v })}>
        <label>Full name <input name="full_name" required maxLength={120} /></label>
        <label>Email <input type="email" name="email" required /></label>
        <label>Phone <input name="phone" placeholder="07XXXXXXXX" maxLength={30} /></label>
        <label>National ID (16 digits, stored encrypted) <input name="national_id" inputMode="numeric" pattern="[0-9]{16}" maxLength={16} /></label>
        <label>I am a
          <select name="role" required>
            {['tenant', 'owner', 'manager', 'lender'].map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
          </select>
        </label>
        <label>Institution (lenders only) <input name="institution" maxLength={120} /></label>
        <label>Password (at least 8 characters) <input type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn primary">Create account</button>
      </Form>
      <p>Already registered? <Link href="/login">Sign in</Link>.</p>
    </section>
  );
}
