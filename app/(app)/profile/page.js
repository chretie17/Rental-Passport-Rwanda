'use client';
import { Save, KeyRound, ShieldCheck, Clock } from 'lucide-react';
import { useAuth } from '@/components/Providers';
import { api } from '@/lib/api';
import { Avatar, Badge, Card, Field, Form, PageHeader } from '@/components/ui';
import { ago, dt, ROLE } from '@/lib/format';

const ID = { confirmed: ['Identity confirmed', 'good'], pending: ['Identity pending', 'warn'], rejected: ['Identity rejected', 'bad'] };

export default function Profile() {
  const { user, refresh } = useAuth();
  const [l, t] = ID[user.identity_status] || [user.identity_status, 'neutral'];
  return (
    <>
      <PageHeader title="Profile & security" />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <div className="flex flex-col items-center text-center">
            <Avatar name={user.full_name} size="lg" />
            <p className="mt-3 text-lg font-semibold">{user.full_name}</p>
            <p className="text-sm text-stone-500">{user.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2"><Badge tone="brand">{ROLE[user.role]}</Badge><Badge tone={t} dot>{l}</Badge></div>
          </div>
          <dl className="mt-6 space-y-2 border-t border-stone-100 pt-4 text-sm">
            {user.institution && <div className="flex justify-between"><dt className="text-stone-500">Institution</dt><dd className="font-medium">{user.institution}</dd></div>}
            <div className="flex justify-between"><dt className="text-stone-500">Member since</dt><dd className="font-medium">{dt(user.created_at)}</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-1 text-stone-500"><Clock className="size-3.5" />Last sign-in</dt><dd className="font-medium">{user.last_login_at ? ago(user.last_login_at) : '—'}</dd></div>
          </dl>
          <p className="mt-4 flex gap-2 rounded-lg bg-stone-50 p-3 text-xs text-stone-500"><ShieldCheck className="size-4 shrink-0 text-brand-600" />Your national ID is stored encrypted and shown to no one but administrators confirming your identity.</p>
        </Card>
        <div className="space-y-6 xl:col-span-2">
          <Card title="Personal details">
            <Form reset={false} submitLabel="Save changes" submitIcon={Save} onSubmit={async (v) => { const r = await api('/auth/profile', { method: 'POST', body: v }); await refresh(); return r; }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input name="full_name" required maxLength={120} defaultValue={user.full_name} className="input" /></Field>
                <Field label="Phone"><input name="phone" maxLength={30} defaultValue={user.phone || ''} className="input" placeholder="+250 7xx xxx xxx" /></Field>
                <Field label="Email" hint="Contact an administrator to change your email."><input value={user.email} disabled className="input bg-stone-50 text-stone-500" /></Field>
              </div>
            </Form>
          </Card>
          <Card title="Change password" description="At least 8 characters with letters and numbers. Other sessions are signed out.">
            <Form submitLabel="Change password" submitIcon={KeyRound} onSubmit={(v) => api('/auth/password', { method: 'POST', body: v })}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Current password" className="sm:col-span-2"><input type="password" name="current_password" required autoComplete="current-password" className="input" /></Field>
                <Field label="New password"><input type="password" name="new_password" required minLength={8} autoComplete="new-password" className="input" /></Field>
              </div>
            </Form>
          </Card>
        </div>
      </div>
    </>
  );
}
