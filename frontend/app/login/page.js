'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { Form } from '@/components/ui';

const DEMO = [['alice', 'Tenant with a strong history'], ['eric', 'Tenant with an open dispute'], ['owner', 'Property owner'],
  ['manager', 'Property manager'], ['lender', 'Microfinance officer'], ['reviewer', 'Verification reviewer'], ['admin', 'Administrator']];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  return (
    <div className="hero">
      <div>
        <h1>Verified rental histories for Rwanda</h1>
        <p>Rental Passport replaces informal references with records confirmed by both tenant and landlord, or backed by reviewed evidence.</p>
        <ul>
          <li><strong>Tenants</strong> control who sees their history, and for how long.</li>
          <li><strong>Owners</strong> track occupancy, rent charged and income received by property.</li>
          <li><strong>Lenders</strong> receive authorized, aggregate rental-income summaries.</li>
          <li>Wrong records are fixed through a <strong>fair dispute process</strong>, never edited silently.</li>
        </ul>
        <details>
          <summary>Demo accounts (password <code>Passw0rd!</code>)</summary>
          <ul>{DEMO.map(([k, d]) => <li key={k}><code>{k}@demo.rw</code> — {d}</li>)}</ul>
        </details>
      </div>
      <section className="card">
        <h2>Sign in</h2>
        <Form reset={false} onSubmit={async (v) => { await login(v.email, v.password); router.push('/dashboard'); return false; }}>
          <label>Email <input type="email" name="email" required autoComplete="username" /></label>
          <label>Password <input type="password" name="password" required autoComplete="current-password" /></label>
          <button className="btn primary">Sign in</button>
        </Form>
        <p>No account? <Link href="/register">Create one</Link>.</p>
      </section>
    </div>
  );
}
