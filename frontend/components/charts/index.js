'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, AlertTriangle, X, Minus, Scale } from 'lucide-react';
import { STATUS, compact, monthLabel } from '@/lib/format';

// Validated categorical slots (light mode). See dataviz reference palette.
export const SERIES = ['#257de0', '#f47230'];
const GRID = '#ebe4d8';
const AXIS_TEXT = '#78716c';

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceMax(v) {
  if (!v || v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function Legend({ series }) {
  if (series.length < 2) return null;
  return (
    <div className="mb-3 flex flex-wrap gap-4 text-xs text-stone-600">
      {series.map((s, i) => (
        <span key={s.name} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color || SERIES[i] }} />{s.name}</span>
      ))}
    </div>
  );
}

function Tooltip({ x, y, width, children }) {
  const left = Math.min(Math.max(x, 80), width - 80);
  return (
    <div className="pointer-events-none absolute z-10 -transtone-x-1/2 -transtone-y-full rounded-lg bg-stone-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg" style={{ left, top: y - 8 }}>
      {children}
    </div>
  );
}

function DataTable({ columns, rows }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button onClick={() => setOpen(!open)} className="text-xs font-medium text-stone-500 hover:text-brand-700">{open ? 'Hide data' : 'Show data'}</button>
      {open && (
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-stone-100">
          <table className="w-full text-xs">
            <thead><tr>{columns.map((c, i) => <th key={c} className={`bg-stone-50 px-3 py-1.5 font-semibold text-stone-500 ${i ? 'text-right' : 'text-left'}`}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((r, j) => <tr key={j} className="border-t border-stone-100">{r.map((v, i) => <td key={i} className={`px-3 py-1.5 ${i ? 'text-right tabular-nums' : ''}`}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * Columns per month. data: [{ period, values: [..] }], series: [{ name }].
 * stacked: segments on one column; otherwise side by side.
 */
export function ColumnChart({ data, series, stacked = false, format = compact, fullFormat = format, height = 240 }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 44, r: 8, t: 12, b: 26 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const totals = data.map((d) => (stacked ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values)));
  const max = niceMax(Math.max(...totals, 0));
  const band = iw / Math.max(data.length, 1);
  const groupW = Math.min(band * 0.7, stacked ? 24 : 24 * series.length + 2 * (series.length - 1));
  const barW = stacked ? groupW : (groupW - 2 * (series.length - 1)) / series.length;
  const y = (v) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const step = Math.ceil(data.length / Math.max(1, Math.floor(iw / 44)));

  // Bar with 4px rounded data-end, square at the baseline.
  const bar = (x, top, bottom, w, round) => {
    const h = Math.max(0, bottom - top);
    if (h <= 0) return null;
    const r = round ? Math.min(4, h, w / 2) : 0;
    return `M${x},${bottom} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${bottom} Z`;
  };

  return (
    <div>
      <Legend series={series} />
      <div ref={ref} className="relative">
        <svg width={width} height={height} role="img" aria-label={series.map((s) => s.name).join(' and ') + ' by month'}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={AXIS_TEXT}>{format(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x0 = pad.l + i * band + (band - groupW) / 2;
            let acc = 0;
            const lastNonZero = d.values.reduce((k, v, j) => (v > 0 ? j : k), -1);
            return (
              <g key={d.period} opacity={hover === null || hover === i ? 1 : 0.45}>
                {d.values.map((v, j) => {
                  if (stacked) {
                    const bottom = y(acc) - (acc > 0 ? 2 : 0); // 2px surface gap between segments
                    acc += v;
                    return <path key={j} d={bar(x0, y(acc), bottom, barW, j === lastNonZero) || ''} fill={series[j].color || SERIES[j]} />;
                  }
                  return <path key={j} d={bar(x0 + j * (barW + 2), y(v), y(0), barW, true) || ''} fill={series[j].color || SERIES[j]} />;
                })}
                {i % step === 0 && <text x={pad.l + i * band + band / 2} y={height - 8} textAnchor="middle" fontSize="11" fill={AXIS_TEXT}>{monthLabel(d.period)}</text>}
                <rect x={pad.l + i * band} y={pad.t} width={band} height={ih} fill="transparent"
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <Tooltip x={pad.l + hover * band + band / 2} y={y(totals[hover])} width={width}>
            <p className="mb-1 font-semibold">{monthLabel(data[hover].period, true)}</p>
            {series.map((s, j) => (
              <p key={s.name} className="flex items-center gap-2"><span className="size-2 rounded-sm" style={{ background: s.color || SERIES[j] }} />{s.name}: <span className="font-medium">{fullFormat(data[hover].values[j])}</span></p>
            ))}
          </Tooltip>
        )}
      </div>
      <DataTable columns={['Month', ...series.map((s) => s.name)]} rows={data.map((d) => [monthLabel(d.period, true), ...d.values.map(fullFormat)])} />
    </div>
  );
}

/** Single-series line for a 0..1 rate. data: [{ period, value }] (value may be null). */
export function RateLine({ data, name, height = 220, color = SERIES[0] }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 40, r: 44, t: 14, b: 26 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const x = (i) => pad.l + (data.length < 2 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v) => pad.t + ih - v * ih;
  const pts = data.map((d, i) => (d.value === null ? null : [x(i), y(d.value)]));
  const segs = [];
  let cur = [];
  pts.forEach((p) => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } });
  if (cur.length) segs.push(cur);
  const lastIdx = pts.map((p, i) => (p ? i : -1)).filter((i) => i >= 0).pop();
  const step = Math.ceil(data.length / Math.max(1, Math.floor(iw / 44)));
  const pc = (v) => `${Math.round(v * 100)}%`;
  return (
    <div>
      <div ref={ref} className="relative">
        <svg width={width} height={height} role="img" aria-label={`${name} by month`}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (data.length - 1));
            setHover(i >= 0 && i < data.length ? i : null);
          }} onMouseLeave={() => setHover(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={AXIS_TEXT}>{pc(t)}</text>
            </g>
          ))}
          {segs.map((s, k) => (
            <g key={k}>
              <path d={`M${s[0][0]},${y(0)} L${s.map((p) => p.join(',')).join(' L')} L${s[s.length - 1][0]},${y(0)} Z`} fill={color} opacity="0.1" />
              <path d={`M${s.map((p) => p.join(',')).join(' L')}`} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {data.map((d, i) => i % step === 0 && <text key={d.period} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill={AXIS_TEXT}>{monthLabel(d.period)}</text>)}
          {lastIdx !== undefined && (
            <g>
              <circle cx={pts[lastIdx][0]} cy={pts[lastIdx][1]} r="5" fill={color} stroke="#fff" strokeWidth="2" />
              <text x={pts[lastIdx][0] + 9} y={pts[lastIdx][1]} dy="0.32em" fontSize="12" fontWeight="600" fill="#1f1b17">{pc(data[lastIdx].value)}</text>
            </g>
          )}
          {hover !== null && pts[hover] && (
            <g>
              <line x1={pts[hover][0]} x2={pts[hover][0]} y1={pad.t} y2={pad.t + ih} stroke="#a8a29e" strokeWidth="1" />
              <circle cx={pts[hover][0]} cy={pts[hover][1]} r="5" fill={color} stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>
        {hover !== null && pts[hover] && (
          <Tooltip x={pts[hover][0]} y={pts[hover][1]} width={width}>
            <p className="font-semibold">{monthLabel(data[hover].period, true)}</p>
            <p>{name}: <span className="font-medium">{pc(data[hover].value)}</span></p>
          </Tooltip>
        )}
      </div>
      <DataTable columns={['Month', name]} rows={data.map((d) => [monthLabel(d.period, true), d.value === null ? '—' : `${(d.value * 100).toFixed(1)}%`])} />
    </div>
  );
}

/** Horizontal bars with the value at the tip. items: [{ label, value }] */
export function BarList({ items, format = (v) => v.toLocaleString('en-US'), color = SERIES[0] }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label} className="text-sm">
          <div className="mb-1 flex justify-between gap-3"><span className="text-stone-600">{i.label}</span><span className="font-semibold tabular-nums">{format(i.value)}</span></div>
          <div className="h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}

const CELL = {
  good: ['bg-emerald-500 text-white', Check],
  warn: ['bg-amber-400 text-amber-950', AlertTriangle],
  bad: ['bg-rose-500 text-white', X],
  neutral: ['bg-stone-200 text-stone-500', Minus],
  violet: ['bg-violet-500 text-white', Scale],
};

/** 12-month payment record: one cell per month, status shown by colour + icon + label. */
export function StatusTimeline({ items }) {
  const [hover, setHover] = useState(null);
  if (!items.length) return <p className="text-sm text-stone-500">No months recorded yet.</p>;
  return (
    <div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((m, i) => {
          const [label, tone] = STATUS[m.status] || [m.status, 'neutral'];
          const [cls, Icon] = CELL[tone];
          return (
            <div key={m.period} className="relative flex flex-col items-center gap-1" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div className={`grid h-10 w-full max-w-12 place-items-center rounded-lg ${cls}`} aria-label={`${monthLabel(m.period, true)}: ${label}`}><Icon className="size-4" /></div>
              <span className="text-[11px] text-stone-500">{monthLabel(m.period)}</span>
              {hover === i && (
                <div className="absolute bottom-full z-10 mb-1 rounded-lg bg-stone-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg">
                  <p className="font-semibold">{monthLabel(m.period, true)} · {label}</p>
                  <p>Paid RWF {Math.round(m.paid).toLocaleString('en-US')} of {Math.round(m.due).toLocaleString('en-US')}</p>
                  <p>{m.verified ? 'Verified' : 'Not yet verified'} · {m.property}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
        {[['good', 'On time'], ['warn', 'Late / partial'], ['bad', 'Unpaid'], ['violet', 'Disputed'], ['neutral', 'Not yet due']].map(([t, l]) => {
          const [cls, Icon] = CELL[t];
          return <span key={t} className="inline-flex items-center gap-1.5"><span className={`grid size-4 place-items-center rounded ${cls}`}><Icon className="size-2.5" /></span>{l}</span>;
        })}
      </div>
    </div>
  );
}

/** Semicircle-free hero gauge: a big number with a progress ring. */
export function Ring({ value, size = 120, label }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const v = value === null || value === undefined ? 0 : value;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ece5d9" strokeWidth="10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`} className="text-ink-900 transition-all" />
      </svg>
      <div className="absolute text-center">
        <p className="font-display text-[28px] font-medium tabular-nums">{value === null || value === undefined ? '—' : `${Math.round(v * 100)}%`}</p>
        {label && <p className="text-[11px] text-stone-500">{label}</p>}
      </div>
    </div>
  );
}
