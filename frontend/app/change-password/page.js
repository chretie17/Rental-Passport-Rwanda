'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';
import { api } from '@/lib/api';
import { useAuth, useToast } from '@/components/Providers';
import { Button } from '@/components/ui';

export default function ChangePassword() {
  const { user, loading, refresh, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);

  async function submit(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    if (v.new_password !== v.confirm) return toast('error', 'The new passwords do not match.');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', body: v });
      const u = await refresh();
      toast('success', 'Password set. Welcome!');
      router.replace(u.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      toast('error', err.message);
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Set your own password" subtitle="Your account was given a one-time password. Choose a new one to continue.">
      <form onSubmit={submit} className="space-y-5">
        <label className="block"><span className="label">One-time (current) password</span><input className="input" type="password" name="current_password" required autoComplete="current-password" /></label>
        <label className="block"><span className="label">New password</span><input className="input" type="password" name="new_password" required minLength={8} autoComplete="new-password" /></label>
        <label className="block"><span className="label">Confirm new password</span><input className="input" type="password" name="confirm" required minLength={8} autoComplete="new-password" /></label>
        <Button type="submit" size="lg" className="w-full" loading={busy} icon={KeyRound}>Save password</Button>
        <button type="button" onClick={logout} className="w-full text-center text-sm text-slate-500 hover:text-slate-700">Sign out</button>
      </form>
    </AuthLayout>
  );
}
