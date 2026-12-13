import Link from 'next/link';

export function LogoMark({ className = 'size-9', light }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="10" fill={light ? '#f6f2ea' : '#1f1b17'} />
      {/* a roof that doubles as a tick: a home, confirmed */}
      <path d="M9 21.5 20 11l11 10.5" fill="none" stroke="#e2ae48" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 21v8h12v-8" fill="none" stroke={light ? '#1f1b17' : '#f6f2ea'} strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="18" y="23.5" width="4" height="5.5" rx="0.8" fill="#bf5f36" />
    </svg>
  );
}

export default function Logo({ href = '/', light }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <LogoMark light={light} />
      <span className="leading-none">
        <span className={`block font-display text-[17px] font-medium ${light ? 'text-paper' : 'text-ink-900'}`}>Rental Passport</span>
        <span className={`mt-1 block text-[10px] font-semibold tracking-[0.22em] uppercase ${light ? 'text-gold-300' : 'text-brand-600'}`}>Rwanda</span>
      </span>
    </Link>
  );
}
