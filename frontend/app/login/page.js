'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';
import { useAuth, useToast } from '@/components/Providers';
import { Button } from '@/components/ui';

const DEMO = [
  ['alice', 'Alice · tenant'], ['eric', 'Eric · tenant with a dispute'], ['owner', 'Jean Bosco · landlord'], ['owner2', 'Claudine · landlord'],
  ['manager', 'Patrick · property manager'], ['lender', 'Olivier · microfinance'], ['reviewer', 'Diane · reviewer'], ['admin', 'Administrator'],
];

function LoginForm() {
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await login(email, password);
      if (r.mustChangePassword) router.replace('/change-password');
      else router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : r.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      toast('error', err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to pick up where you left off.">
      <form onSubmit={submit} className="space-y-5">
        <label className="block"><span className="label">Email address</span>
          <input className="input" type="email" name="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label className="block"><span className="label">Password</span>
          <span className="relative block">
            <input className="input pr-10" name="password" type={show ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-3 text-stone-400 hover:text-stone-600" aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </span>
        </label>
        <Button type="submit" className="w-full" size="lg" loading={busy} icon={LogIn}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-500">New to Rental Passport? <Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link></p>

      <div className="mt-10 border-t border-line pt-6">
        <p className="text-sm text-stone-600">Just looking around? Pick someone to sign in as. Every demo account uses the password <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[13px] text-ink-900">Passw0rd!</code></p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO.map(([k, label]) => (
            <button key={k} type="button" onClick={() => { setEmail(`${k}@demo.rw`); setPassword('Passw0rd!'); }}
              className="rounded-lg border border-line bg-white px-3 py-2.5 text-left text-xs transition hover:border-brand-300 hover:bg-brand-50/50">
              <span className="block font-medium text-ink-900">{label}</span><span className="text-stone-500">{k}@demo.rw</span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() { return <Suspense><LoginForm /></Suspense>; }
