'use client';
import { useState } from 'react';
import { Mail, Check, Reply } from 'lucide-react';
import { useAction, useData } from '@/components/Providers';
import { api } from '@/lib/api';
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoading, Tabs } from '@/components/ui';
import { ago } from '@/lib/format';

const TOPIC = { tenant: 'Tenant', landlord: 'Landlord', lender: 'Lender', partnership: 'Partner', other: 'Other' };

export default function Messages() {
  const { data, error, reload } = useData('/admin/messages');
  const action = useAction();
  const [tab, setTab] = useState('open');
  if (!data) return <PageLoading error={error} />;
  const open = data.messages.filter((m) => !m.handled_at);
  const list = tab === 'open' ? open : data.messages.filter((m) => m.handled_at);
  return (
    <>
      <PageHeader eyebrow="Administration" title="Messages" description="What people sent through the public contact page. Reply by email, then mark the message as handled." />
      <Tabs value={tab} onChange={setTab} tabs={[['open', 'Waiting', open.length], ['done', 'Handled', data.messages.length - open.length]]} />
      <Card flush>
        {list.length ? (
          <ul className="divide-y divide-line/70">{list.map((m) => (
            <li key={m.id} className="flex flex-wrap gap-4 px-5 py-5">
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm"><span className="font-medium text-ink-900">{m.name}</span><span className="text-stone-500">{m.email}</span><Badge>{TOPIC[m.topic] || m.topic}</Badge><span className="text-xs text-stone-400">{ago(m.created_at)}</span></p>
                <p className="mt-2 max-w-3xl text-[15px] leading-relaxed whitespace-pre-line text-stone-700">{m.message}</p>
              </div>
              <div className="flex items-start gap-2">
                <Button size="sm" variant="secondary" icon={Reply} href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to Rental Passport')}`}>Reply</Button>
                {!m.handled_at && <Button size="sm" icon={Check} onClick={async () => { if (await action(() => api(`/admin/messages/${m.id}/handled`, { method: 'POST' }))) reload(); }}>Handled</Button>}
              </div>
            </li>
          ))}</ul>
        ) : <EmptyState icon={Mail} title={tab === 'open' ? 'Inbox zero' : 'Nothing handled yet'}>{tab === 'open' ? 'No messages waiting for a reply.' : ''}</EmptyState>}
      </Card>
    </>
  );
}
