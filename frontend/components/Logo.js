import Link from 'next/link';
import { useId } from 'react';

export function LogoMark({ className = 'size-9' }) {
  const id = `rp-logo-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6a5df1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${id})`} />
      <path d="M11 29V12.5a1.5 1.5 0 0 1 1.5-1.5H21a6.5 6.5 0 0 1 0 13h-4" fill="none" stroke="#fcd581" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21.5 24l6.5 5" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ href = '/', light }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className={`block text-[15px] font-semibold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>Rental Passport</span>
        <span className={`block text-[11px] font-medium tracking-[0.18em] uppercase ${light ? 'text-gold-300' : 'text-brand-600'}`}>Rwanda</span>
      </span>
    </Link>
  );
}
