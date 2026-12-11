'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Loader2, Inbox, X } from 'lucide-react';
import { STATUS, LEVEL, initials } from '@/lib/format';
import { useToast } from '@/components/Providers';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

const VARIANT = {
  primary: 'bg-ink-900 text-paper shadow-sm hover:bg-ink-700 focus-visible:ring-brand-500/30',
  secondary: 'border border-line bg-white text-ink-900 shadow-xs hover:border-stone-300 hover:bg-paper focus-visible:ring-stone-400/20',
  clay: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:ring-brand-500/30',
  ghost: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
  danger: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-500/30',
  'danger-outline': 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
  gold: 'bg-gold-400 text-ink-900 shadow-sm hover:bg-gold-300',
};
const SIZE = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2' };

export function Button({ variant = 'primary', size = 'md', href, loading, icon: Icon, className, children, ...rest }) {
  const cls = cx('inline-flex items-center justify-center rounded-lg font-semibold whitespace-nowrap transition focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT[variant], SIZE[size], className);
  const inner = <>{loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}{children}</>;
  if (href) return <Link href={href} className={cls} {...rest}>{inner}</Link>;
  return <button className={cls} disabled={loading || rest.disabled} {...rest}>{inner}</button>;
}

export function Card({ title, description, actions, children, className, bodyClass = 'p-5', flush }) {
  return (
    <section className={cx('card', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
          <div>
            {title && <h2 className="font-display text-[17px] font-medium text-ink-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={flush ? '' : bodyClass}>{children}</div>
    </section>
  );
}

const TONES = {
  good: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  warn: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  bad: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  neutral: 'bg-stone-100 text-stone-600 ring-stone-500/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/15',
};
export function Badge({ tone = 'neutral', children, dot, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}
export const StatusBadge = ({ status }) => { const [l, t] = STATUS[status] || [status, 'neutral']; return <Badge tone={t} dot>{l}</Badge>; };
export const LevelBadge = ({ level }) => { const [l, t] = LEVEL[level] || [level, 'neutral']; return <Badge tone={t} dot>{l}</Badge>; };

export function PageHeader({ title, description, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-brand-600 uppercase">{eyebrow}</p>}
        <h1 className="text-[28px] leading-tight font-medium text-ink-900 sm:text-[34px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-stone-600">{description}</p>}
      </div>
      {actions && <div className="print:hidden flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand', trend }) {
  const ring = { brand: 'bg-brand-50 text-brand-700', blue: 'bg-sky-50 text-sky-700', gold: 'bg-amber-50 text-amber-700', violet: 'bg-violet-50 text-violet-700', rose: 'bg-rose-50 text-rose-700', slate: 'bg-paper-2 text-stone-600' }[tone];
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        {Icon && <span className={cx('grid size-9 place-items-center rounded-full', ring)}><Icon className="size-[18px]" /></span>}
      </div>
      <p className="mt-3 font-display text-[30px] leading-none font-medium text-ink-900 tabular-nums">{value}</p>
      {(hint || trend) && <p className="mt-2 text-xs text-stone-500">{trend}{hint}</p>}
    </div>
  );
}

export function Avatar({ name, size = 'md', className }) {
  const s = { sm: 'size-7 text-[11px]', md: 'size-9 text-xs', lg: 'size-14 text-lg' }[size];
  // Each person keeps the same warm colour, picked from their name.
  const tones = ['bg-brand-100 text-brand-800', 'bg-amber-100 text-amber-900', 'bg-emerald-100 text-emerald-900', 'bg-sky-100 text-sky-900', 'bg-rose-100 text-rose-900', 'bg-stone-200 text-stone-800'];
  const tone = tones[[...(name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tones.length];
  return <span className={cx('grid shrink-0 place-items-center rounded-full font-semibold', tone, s, className)}>{initials(name)}</span>;
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full border border-dashed border-stone-300 text-stone-400"><Icon className="size-5" /></span>
      <p className="mt-4 font-display text-lg font-medium text-ink-900">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-stone-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) { return <div className={cx('animate-pulse rounded-lg bg-stone-200/70', className)} />; }

export function PageLoading({ error }) {
  if (error) return <div className="card p-8 text-center"><p className="font-semibold text-stone-900">Could not load this page</p><p className="mt-1 text-sm text-rose-600">{error}</p></div>;
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function Field({ label, hint, children, className }) {
  return <label className={cx('block', className)}><span className="label">{label}</span>{children}{hint && <span className="hint block">{hint}</span>}</label>;
}

export function Table({ children, className }) {
  return <div className={cx('overflow-x-auto', className)}><table className="table-base">{children}</table></div>;
}

export function Modal({ open, onClose, title, description, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-stone-900/40 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" className={cx('my-8 w-full rounded-2xl bg-white shadow-2xl', wide ? 'max-w-2xl' : 'max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-4">
          <div><h3 className="text-lg font-semibold">{title}</h3>{description && <p className="mt-0.5 text-sm text-stone-500">{description}</p>}</div>
          <button onClick={onClose} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/**
 * Form: collects named fields, calls onSubmit(values, el), shows a toast with the result.
 * Return false from onSubmit to suppress the success toast.
 */
export function Form({ onSubmit, children, className, reset = true, submitLabel, submitIcon, submitVariant = 'primary', footer }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function handle(e) {
    e.preventDefault();
    const el = e.currentTarget;
    const values = Object.fromEntries(new FormData(el));
    setBusy(true);
    try {
      const r = await onSubmit(values, el);
      if (r !== false) toast('success', (r && r.message) || 'Saved.');
      if (reset && r !== false) el.reset();
    } catch (err) {
      toast('error', err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={handle} className={className}>
      <fieldset disabled={busy} className="contents">{children}</fieldset>
      {(submitLabel || footer) && (
        <div className="mt-5 flex items-center justify-end gap-2">
          {footer}
          {submitLabel && <Button type="submit" loading={busy} icon={submitIcon} variant={submitVariant}>{submitLabel}</Button>}
        </div>
      )}
    </form>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-stone-200">
      {tabs.map(([key, label, count]) => (
        <button key={key} onClick={() => onChange(key)}
          className={cx('-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition',
            value === key ? 'border-brand-600 text-brand-700' : 'border-transparent text-stone-500 hover:text-stone-800')}>
          {label}{count !== undefined && <span className={cx('rounded-full px-1.5 text-xs', value === key ? 'bg-brand-100 text-brand-700' : 'bg-stone-100 text-stone-500')}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, tone = 'brand' }) {
  const c = { brand: 'bg-brand-500', gold: 'bg-gold-500', rose: 'bg-rose-500', blue: 'bg-series-1' }[tone];
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100"><div className={cx('h-full rounded-full', c)} style={{ width: `${Math.max(0, Math.min(1, value || 0)) * 100}%` }} /></div>;
}
