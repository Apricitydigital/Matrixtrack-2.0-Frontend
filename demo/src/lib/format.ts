// Number and date formatting. Indian digit grouping (2,22,363) in both languages.

import type { DemoTime } from '../types';

const intFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const oneDp = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const fmtInt = (n: number) => intFmt.format(n);
export const fmtDec = (n: number) => oneDp.format(n);

/** ratio 0..1 → "73.7%". Returns "–" when there is nothing to divide. */
export function fmtPct(part: number, whole: number): string {
  if (!whole) return '–';
  return `${oneDp.format((part / whole) * 100)}%`;
}

export const pct = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

// ---------- Dates (IST) ----------

const IST_OFFSET_MIN = 330;

/** Today's calendar date in IST as a UTC-midnight timestamp. */
function istTodayUtcMidnight(): number {
  const now = Date.now() + IST_OFFSET_MIN * 60_000;
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Real instant for a demo time (days ago + minutes after IST midnight). */
export function demoTimeToDate(t: DemoTime): Date {
  return new Date(istTodayUtcMidnight() - t.d * 86_400_000 + (t.m - IST_OFFSET_MIN) * 60_000);
}

const locale = (lang: string) => (lang === 'hi' ? 'hi-IN' : 'en-IN');

export function fmtDay(daysAgo: number, lang: string): string {
  return new Intl.DateTimeFormat(locale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(demoTimeToDate({ d: daysAgo, m: 12 * 60 }));
}

/** Short date for chart axes, e.g. "14 Nov". */
export function fmtDayShort(daysAgo: number, lang: string): string {
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(
    demoTimeToDate({ d: daysAgo, m: 12 * 60 }),
  );
}

/** Clock time from minutes after midnight, e.g. "6:15 am". */
export function fmtClock(m: number, lang: string): string {
  return new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(
    demoTimeToDate({ d: 0, m }),
  );
}

/** Day of month only, e.g. "14", for compact chart labels. */
export function fmtDayNum(daysAgo: number, lang: string): string {
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', timeZone: 'Asia/Kolkata' }).format(
    demoTimeToDate({ d: daysAgo, m: 12 * 60 }),
  );
}

export function fmtDateTime(t: DemoTime, lang: string): string {
  return new Intl.DateTimeFormat(locale(lang), {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(demoTimeToDate(t));
}
