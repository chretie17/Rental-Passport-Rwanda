'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, IdCard, KeyRound, Building2, FileText, BarChart3, Share2, Inbox, Scale, ShieldCheck, Users,
  ScrollText, Fingerprint, Bell, Menu, X, LogOut, UserRound, ChevronDown, Handshake, FileCheck2, Landmark, Search, Mail,
} from 'lucide-react';
import { useAuth } from './Providers';
import { api } from '@/lib/api';
import { Avatar, cx } from './ui';
import Logo, { LogoMark } from './Logo';
import Imigongo from './Imigongo';
import { ROLE, ago } from '@/lib/format';

const NAV = {
  tenant: [{ items: [['/dashboard', 'Overview', LayoutDashboard], ['/history', 'My rental passport', IdCard], ['/tenancies', 'Tenancies', KeyRound], ['/consents', 'Sharing & privacy', Share2], ['/disputes', 'Disputes', Scale]] },
    { label: 'Moving?', items: [['/homes', 'Find a home', Search]] }],
  owner: [
    { items: [['/dashboard', 'Overview', LayoutDashboard], ['/properties', 'Properties', Building2], ['/tenancies', 'Tenancies', KeyRound], ['/reports', 'Performance', BarChart3]] },
    { label: 'Sharing', items: [['/consents', 'Lender access', Landmark], ['/shared', 'Shared with me', Inbox], ['/disputes', 'Disputes', Scale]] },
  ],
  manager: [
    { items: [['/dashboard', 'Overview', LayoutDashboard], ['/properties', 'Properties', Building2], ['/tenancies', 'Tenancies', KeyRound], ['/reports', 'Performance', BarChart3]] },
    { label: 'Sharing', items: [['/shared', 'Shared with me', Inbox], ['/disputes', 'Disputes', Scale]] },
  ],
  lender: [{ items: [['/dashboard', 'Overview', LayoutDashboard], ['/shared', 'Shared with me', Handshake]] }],
  reviewer: [{ items: [['/dashboard', 'Overview', LayoutDashboard], ['/review', 'Review queue', FileCheck2], ['/disputes', 'Disputes', Scale], ['/tenancies', 'Tenancies', KeyRound], ['/admin/integrity', 'Integrity', Fingerprint]] }],
  admin: [
    { label: 'Administration', items: [['/admin', 'Overview', LayoutDashboard], ['/admin/users', 'Users & identity', Users], ['/review', 'Review queue', FileCheck2], ['/disputes', 'Disputes', Scale], ['/admin/consents', 'Consents', Share2], ['/admin/messages', 'Messages', Mail], ['/admin/audit', 'Audit log', ScrollText], ['/admin/integrity', 'Integrity', ShieldCheck]] },
    { label: 'Records', items: [['/properties', 'Properties', Building2], ['/tenancies', 'Tenancies', KeyRound], ['/reports', 'Performance', BarChart3]] },
  ],
};

function isActive(pathname, href) {
  if (href === '/admin' || href === '/dashboard') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ user, onNavigate }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col border-r border-line bg-paper-2">
      <div className="px-5 pt-5 pb-7"><Logo href={user.role === 'admin' ? '/admin' : '/dashboard'} /></div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3">
        {NAV[user.role].map((group, gi) => (
          <div key={gi}>
            {group.label && <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.14em] text-stone-400 uppercase">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items.map(([href, label, Icon]) => {
                const active = isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link href={href} onClick={onNavigate}
                      className={cx('group flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition',
                        active ? 'bg-white font-medium text-ink-900 shadow-xs ring-1 ring-line' : 'text-stone-600 hover:bg-white/60 hover:text-ink-900')}>
                      <Icon className={cx('size-[18px]', active ? 'text-brand-600' : 'text-stone-400 group-hover:text-stone-600')} strokeWidth={active ? 2.2 : 1.8} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="m-3 overflow-hidden rounded-lg border border-line bg-white">
        <Imigongo className="block h-2.5 w-full" />
        <div className="p-3 text-xs leading-relaxed text-stone-500">
          <p className="font-medium text-ink-900">Demo data</p>
          <p>Every person, home and payment here is made up for this prototype.</p>
        </div>
      </div>
    </div>
  );
}

function Notifications({ unread, onRead }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const r = await api('/notifications').catch(() => ({ items: [] }));
      setItems(r.items);
      onRead();
    }
  };
  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} className="relative grid size-10 place-items-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-stone-800" aria-label="Notifications">
        <Bell className="size-5" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3"><p className="font-semibold">Notifications</p><Link href="/notifications" onClick={() => setOpen(false)} className="text-xs font-medium text-brand-600">View all</Link></div>
          <ul className="max-h-96 divide-y divide-stone-100 overflow-y-auto">
            {items === null && <li className="px-4 py-6 text-center text-sm text-stone-500">Loading…</li>}
            {items && !items.length && <li className="px-4 py-6 text-center text-sm text-stone-500">You are all caught up.</li>}
            {items && items.slice(0, 12).map((n) => (
              <li key={n.id}>
                <Link href={n.link || '/notifications'} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-stone-50">
                  <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read_at ? 'bg-stone-200' : 'bg-brand-500')} />
                  <span className="text-sm"><span className="text-stone-700">{n.message}</span><span className="mt-0.5 block text-xs text-stone-400">{ago(n.created_at)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function UserMenu({ user, logout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 hover:bg-stone-100">
        <Avatar name={user.full_name} />
        <span className="hidden text-left sm:block">
          <span className="block text-sm leading-tight font-semibold text-stone-900">{user.full_name}</span>
          <span className="block text-xs leading-tight text-stone-500">{ROLE[user.role]}</span>
        </span>
        <ChevronDown className="hidden size-4 text-stone-400 sm:block" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-stone-200 bg-white py-1 shadow-xl">
          <div className="border-b border-stone-100 px-4 py-3"><p className="truncate text-sm font-semibold">{user.full_name}</p><p className="truncate text-xs text-stone-500">{user.email}</p></div>
          <Link href="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50"><UserRound className="size-4" />Profile & security</Link>
          <button onClick={logout} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"><LogOut className="size-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function AppShell({ children }) {
  const { user, loading, unread, logout, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (user.must_change_password) router.replace('/change-password');
    else if (user.role === 'admin' && pathname === '/dashboard') router.replace('/admin');
  }, [user, loading, router, pathname]);

  if (loading || !user || user.must_change_password) {
    return <div className="grid min-h-screen place-items-center"><div className="size-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" /></div>;
  }

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block print:!hidden"><Sidebar user={user} /></aside>
      {mobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setMobile(false)} />
          <aside className="absolute inset-y-0 left-0 w-72"><Sidebar user={user} onNavigate={() => setMobile(false)} /></aside>
          <button onClick={() => setMobile(false)} className="absolute top-4 left-[19rem] rounded-full bg-white p-2" aria-label="Close menu"><X className="size-5" /></button>
        </div>
      )}
      <header className="sticky top-0 z-30 flex h-16 print:hidden items-center gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur sm:px-6">
        <button onClick={() => setMobile(true)} className="rounded-lg p-2 text-stone-600 hover:bg-stone-100 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
        <div className="flex-1">
          {user.identity_status !== 'confirmed' && (
            <span className="hidden items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200 md:inline-flex">
              <ShieldCheck className="size-3.5" /> Identity {user.identity_status}: an administrator must confirm it before you can act on records
            </span>
          )}
        </div>
        <Notifications unread={unread} onRead={() => refresh()} />
        <UserMenu user={user} logout={logout} />
      </header>
      {user.identity_status !== 'confirmed' && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 md:hidden">Identity {user.identity_status}: an administrator must confirm it before you can act on records.</div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:p-0">
        <div className="mb-6 hidden items-center justify-between border-b border-stone-200 pb-4 print:flex"><LogoMark className="size-8" /><p className="text-xs text-stone-500">Rental Passport Rwanda · generated {new Date().toLocaleString('en-GB')} for {user.full_name} · simulated prototype data</p></div>
        {children}
      </main>
    </div>
  );
}
