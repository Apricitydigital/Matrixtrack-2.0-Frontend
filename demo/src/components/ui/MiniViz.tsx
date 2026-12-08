import type { ReactNode } from 'react';
import { User } from 'lucide-react';
import type { Rag } from '../../types';
import { RAG_FILL } from '../../lib/rag';

// Decorative mini-visuals for KPI tiles. The number beside them carries the meaning, so all are aria-hidden.
const STROKE: Record<Rag, string> = { green: 'stroke-good', amber: 'stroke-watch', red: 'stroke-act' };
const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** Daily bars, oldest first; a null day (nothing reported) shows as a short grey stub. No rag = neutral navy. */
export function MiniBars({ values, rag }: { values: (number | null)[]; rag?: Rag }) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  return (
    <div aria-hidden="true" className="flex h-10 max-w-44 items-end gap-0.5">
      {values.map((v, i) => (
        <span
          key={i}
          className={`bar-y flex-1 rounded-t-[2px] ${v === null ? 'bg-track' : rag ? RAG_FILL[rag] : 'bg-navy-soft'}`}
          style={{ height: v === null ? '8%' : `${Math.max(8, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

/** Real "Inspections completed" chart: soft blue daily bars with a dashed average line. */
export function DailyBars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const avg = values.reduce((a, v) => a + v, 0) / Math.max(1, values.length);
  return (
    <div aria-hidden="true" className="relative flex h-14 items-end gap-1">
      {values.map((v, i) => (
        <span key={i} className={`bar-y flex-1 rounded-t-[3px] ${v >= avg ? 'bg-blue/55' : 'bg-blue-soft'}`} style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />
      ))}
      <span className="absolute inset-x-0 border-t border-dashed border-steel/60" style={{ bottom: `${(avg / max) * 100}%` }} />
    </div>
  );
}

/** Progress ring, 0-100, with an optional label in the middle. Stroke: a rag colour, or any stroke class. */
export function Ring({ value, rag, stroke, className = 'size-14', children }: { value: number; rag?: Rag; stroke?: string; className?: string; children?: ReactNode }) {
  const r = 15.9155; // circumference = 100, so dasharray is the percentage
  const ring = (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={`-rotate-90 ${children ? 'size-full' : className}`}>
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-track" />
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${clamp(value)} 100`} className={stroke ?? (rag ? STROKE[rag] : 'stroke-navy-soft')} />
    </svg>
  );
  if (!children) return ring;
  return (
    <div className={`relative ${className}`}>
      {ring}
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Donut of parts (real Inspection status and Location coverage charts). Fill = CSS colour. */
export function Donut({ parts, className = 'size-44', children }: { parts: { value: number; fill: string }[]; className?: string; children?: ReactNode }) {
  const r = 15.9155;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  let at = 0;
  return (
    <div className={`relative shrink-0 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 40 40" className="size-full -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="7" className="stroke-track" />
        {parts.map((p, i) => {
          const len = (p.value / total) * 100;
          const el = len > 0 && (
            <circle key={i} cx="20" cy="20" r={r} fill="none" strokeWidth="7" stroke={p.fill} strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-at} />
          );
          at += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

/** Real "How clean is the city?" gauge: half circle, track split at 60% and 80%, value arc in its rag colour. */
export function Gauge({ value, rag, children }: { value: number; rag: Rag; children?: ReactNode }) {
  const pt = (p: number) => {
    const a = Math.PI * (1 - p / 100);
    return `${(50 + 40 * Math.cos(a)).toFixed(2)} ${(50 - 40 * Math.sin(a)).toFixed(2)}`;
  };
  const arc = (a: number, b: number) => `M ${pt(a)} A 40 40 0 0 1 ${pt(b)}`;
  return (
    <div className="relative mx-auto w-full max-w-72">
      <svg aria-hidden="true" viewBox="0 0 100 56" className="w-full">
        {[
          [0, 59],
          [61, 79],
          [81, 100],
        ].map(([a, b]) => (
          <path key={a} d={arc(a, b)} fill="none" strokeWidth="8" className="stroke-track" />
        ))}
        {value > 0 && (
          <path
            d={arc(0, clamp(value))}
            pathLength={100}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            className={`arc-draw drop-shadow-[0_2px_3px_rgb(31_58_77/0.3)] ${STROKE[rag]}`}
          />
        )}
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center">{children}</div>
    </div>
  );
}

/** Real "Report target progress": 20 blocks, each 5%, the last one partly filled. */
export function Segments({ value }: { value: number }) {
  const twentieths = clamp(value) / 5;
  return (
    <div aria-hidden="true" className="grid grid-cols-20 gap-0.5">
      {Array.from({ length: 20 }, (_, i) => (
        <span key={i} className="h-2.5 overflow-hidden rounded-[2px] bg-track">
          <span className="block h-full bg-blue" style={{ width: `${Math.max(0, Math.min(1, twentieths - i)) * 100}%` }} />
        </span>
      ))}
    </div>
  );
}

/** 20 x 5 squares, one per 1%, as on the real Coverage card. */
export function UnitGrid({ value, rag, className = 'w-full max-w-40' }: { value: number; rag: Rag; className?: string }) {
  const on = Math.round(clamp(value));
  return (
    <div aria-hidden="true" className={`grid grid-cols-20 gap-px ${className}`}>
      {Array.from({ length: 100 }, (_, i) => (
        <span key={i} className={`aspect-square rounded-[1px] ${i < on ? RAG_FILL[rag] : 'bg-track'}`} />
      ))}
    </div>
  );
}

/** Ten people in the real dashboard's blue, filled by share (the last one partly). */
export function PeopleRow({ value }: { value: number; rag?: Rag }) {
  const tenths = clamp(value) / 10;
  return (
    <div aria-hidden="true" className="grid max-w-56 grid-cols-10 gap-1">
      {Array.from({ length: 10 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, tenths - i));
        return (
          <span key={i} className="relative block">
            <User className="h-auto w-full fill-current text-track" />
            <User className="absolute inset-0 h-auto w-full fill-current text-blue" style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }} />
          </span>
        );
      })}
    </div>
  );
}
