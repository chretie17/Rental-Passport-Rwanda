'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useAuth, useData } from '@/components/AuthProvider';
import { Card, Loading } from '@/components/ui';
import { dt } from '@/lib/format';

export default function Notifications() {
  const { data, error } = useData('/notifications');
  const { refresh } = useAuth();
  useEffect(() => { if (data) refresh(); }, [data, refresh]);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <h1>Notifications</h1>
      <Card>
        {!data.items.length && <p className="muted">Nothing yet.</p>}
        <ul className="list">{data.items.map((n) => (
          <li key={n.id} className={n.read_at ? '' : 'unread'}>
            <span className="muted">{dt(n.created_at)}</span> — {n.link ? <Link href={n.link}>{n.message}</Link> : n.message}
          </li>
        ))}</ul>
      </Card>
    </>
  );
}
