'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { ROLE } from '@/lib/format';

const NAV = {
  tenant: [['/history', 'My passport'], ['/tenancies', 'Tenancies'], ['/consents', 'Sharing']],
  owner: [['/properties', 'Properties'], ['/tenancies', 'Tenancies'], ['/reports', 'Reports'], ['/consents', 'Sharing'], ['/shared', 'Shared with me']],
  manager: [['/properties', 'Properties'], ['/tenancies', 'Tenancies'], ['/reports', 'Reports'], ['/shared', 'Shared with me']],
  lender: [['/shared', 'Shared with me']],
  reviewer: [['/review', 'Review'], ['/tenancies', 'Tenancies'], ['/admin/integrity', 'Integrity']],
  admin: [['/review', 'Review'], ['/admin/users', 'Users'], ['/admin/audit', 'Audit'], ['/admin/integrity', 'Integrity'], ['/properties', 'Properties']],
};

export default function Shell({ children }) {
  const { user, unread, logout, loading } = useAuth();
  const pathname = usePathname();
  const links = user ? [['/dashboard', 'Dashboard'], ...NAV[user.role], ['/disputes', 'Disputes']] : [];
  return (
    <>
      <header className="topbar">
        <Link className="brand" href="/"><span className="logo">RP</span> Rental Passport <small>Rwanda</small></Link>
        {user && (
          <>
            <nav>
              {links.map(([href, label]) => (
                <Link key={href} href={href} className={pathname.startsWith(href) ? 'active' : ''}>{label}</Link>
              ))}
              <Link href="/notifications" className={pathname === '/notifications' ? 'active' : ''}>
                Alerts{unread > 0 && <span className="count">{unread}</span>}
              </Link>
            </nav>
            <div className="who">
              <span>{user.full_name} · {ROLE[user.role]}</span>
              <button className="link" onClick={logout}>Sign out</button>
            </div>
          </>
        )}
      </header>
      <div className="simulated">Prototype — all people, properties and payments are simulated. Do not enter real personal data.</div>
      <main>
        {user && user.identity_status !== 'confirmed' && (
          <div className="flash warn">Your identity is <strong>{user.identity_status}</strong>. An administrator must confirm it before you can create, confirm or share records.</div>
        )}
        {loading ? <p className="muted">Loading…</p> : children}
      </main>
      <footer className="foot">Rental Passport Rwanda · Final-year project prototype in collaboration with CONTEXT LTD · Facts, not scores.</footer>
    </>
  );
}
