'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, IdCard, Building2, Users, Landmark } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';
import { api } from '@/lib/api';
import { useToast } from '@/components/Providers';
import { Button, cx } from '@/components/ui';

const ROLES = [
  ['tenant', 'Tenant', 'Build your verified rental history', IdCard],
  ['owner', 'Property owner', 'Manage properties and income', Building2],
  ['manager', 'Property manager', 'Manage properties for owners', Users],
  ['lender', 'Bank / MFI officer', 'Receive authorized summaries', Landmark],
];

export default function RegisterPage() {
  const [role, setRole] = useState('tenant');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function submit(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    if (v.password !== v.confirm) return toast('error', 'The two passwords do not match.');
    setBusy(true);
    try {
      const r = await api('/auth/register', { method: 'POST', body: { ...v, role } });
      toast('success', r.message, 'Account created');
      router.push('/login');
    } catch (err) {
      toast('error', err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Choose how you will use Rental Passport.">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-2">
          {ROLES.map(([key, label, desc, Icon]) => (
            <button type="button" key={key} onClick={() => setRole(key)}
              className={cx('rounded-xl border p-3 text-left transition', role === key ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-500/10' : 'border-stone-200 hover:border-stone-300')}>
              <Icon className={cx('size-5', role === key ? 'text-brand-600' : 'text-stone-400')} />
              <span className="mt-2 block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-stone-500">{desc}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2"><span className="label">Full name</span><input className="input" name="full_name" required maxLength={120} /></label>
          <label className="block"><span className="label">Email</span><input className="input" type="email" name="email" required /></label>
          <label className="block"><span className="label">Phone</span><input className="input" name="phone" placeholder="07XXXXXXXX" maxLength={30} /></label>
          <label className="block sm:col-span-2"><span className="label">National ID <span className="font-normal text-stone-400">(16 digits, stored encrypted)</span></span>
            <input className="input" name="national_id" inputMode="numeric" pattern="[0-9]{16}" maxLength={16} /></label>
          {role === 'lender' && <label className="block sm:col-span-2"><span className="label">Bank or microfinance institution</span><input className="input" name="institution" required maxLength={120} /></label>}
          <label className="block"><span className="label">Password</span><input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
          <label className="block"><span className="label">Confirm password</span><input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" /></label>
        </div>
        <p className="text-xs text-stone-500">At least 8 characters with letters and numbers. An administrator confirms your identity before you can create or share records.</p>
        <Button type="submit" size="lg" className="w-full" loading={busy} icon={UserPlus}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-500">Already registered? <Link href="/login" className="font-semibold text-brand-600">Sign in</Link></p>
    </AuthLayout>
  );
}
