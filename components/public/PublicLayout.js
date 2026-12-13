'use client';
import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';
import Logo from '../Logo';
import Imigongo from '../Imigongo';
import { Button, cx } from '../ui';
import { useAuth } from '../Providers';

const LINKS = [['/homes', 'Homes to rent'], ['/market', 'Rental market'], ['/how-it-works', 'How it works'], ['/about', 'About'], ['/faq', 'Questions']];

export function useHome() {
  const { user } = useAuth() || {};
  return user ? (user.role === 'admin' ? '/admin' : '/dashboard') : null;
}

function Header() {
  const pathname = usePathname();
  const home = useHome();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-[14px] lg:flex">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className={cx('transition hover:text-ink-900', pathname.startsWith(href) ? 'text-ink-900 underline decoration-brand-500 decoration-2 underline-offset-[10px]' : 'text-stone-600')}>{label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {home ? <Button href={home} icon={ArrowRight}>My dashboard</Button> : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-[14px] font-medium text-ink-900 hover:bg-paper-2">Sign in</Link>
              <Button href="/register">Create an account</Button>
            </>
          )}
        </div>
        <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-ink-900 lg:hidden" aria-label="Menu">{open ? <X className="size-5" /> : <Menu className="size-5" />}</button>
      </div>
      {open && (
        <div className="border-t border-line bg-paper px-6 py-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {LINKS.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-2.5 text-[15px] text-ink-900 hover:bg-paper-2">{label}</Link>)}
          </nav>
          <div className="mt-4 flex gap-2">
            {home ? <Button href={home} className="flex-1">My dashboard</Button> : <><Button variant="secondary" href="/login" className="flex-1">Sign in</Button><Button href="/register" className="flex-1">Create an account</Button></>}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-24 bg-ink-900 text-stone-400">
      <Imigongo className="block h-3 w-full" />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">A rental record you own. Built in Kigali as a final-year fintech project with CONTEXT LTD.</p>
        </div>
        {[
          ['Use it', [['/homes', 'Homes to rent'], ['/market', 'Rental market'], ['/register', 'Create an account'], ['/login', 'Sign in']]],
          ['Learn', [['/how-it-works', 'How it works'], ['/about', 'About the project'], ['/faq', 'Questions & answers']]],
          ['The fine print', [['/privacy', 'Privacy'], ['/terms', 'Terms of use'], ['/contact', 'Contact us']]],
        ].map(([title, links]) => (
          <div key={title}>
            <p className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">{title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">{links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-paper">{label}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-stone-500">This is a working prototype. Every person, home and payment you see is made up. Please don&rsquo;t enter real personal data.</p>
      </div>
    </footer>
  );
}

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

// A consistent page opening for the inner public pages.
export function PublicHero({ eyebrow, title, children }) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-6xl px-6 pt-16 pb-12">
        {eyebrow && <p className="text-xs font-semibold tracking-[0.14em] text-brand-600 uppercase">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl text-4xl leading-[1.1] font-medium text-ink-900 sm:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-[17px] leading-relaxed text-stone-600">{children}</div>}
      </div>
    </section>
  );
}

// Long-form text pages (privacy, terms, about).
export function Prose({ children }) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14 text-[17px] leading-[1.75] text-stone-700
      [&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-ink-900
      [&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:text-ink-900
      [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_a]:underline-offset-2
      [&_strong]:font-medium [&_strong]:text-ink-900">
      {children}
    </div>
  );
}
