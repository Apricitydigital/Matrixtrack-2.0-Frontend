import React from 'react';

/* Hook-free SVG charts shared by Ward Ranking, Zone Ranking and Plant & Processing.
   They only draw values they are given; they never recalculate scores. All colours come from CSS variables / props. */

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const fin = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
/** Round a score set out to whole tens so charts use the range the data actually occupies (min span 40). */
export function scoreDomain(scores: number[], extra: (number | null | undefined)[] = []): [number, number] {
  const all = [...scores, ...extra.filter(fin)];
  if (!all.length) return [0, 100];
  let lo = Math.max(0, Math.floor((Math.min(...all) - 4) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...all) + 4) / 10) * 10);
  while (hi - lo < 40) { if (lo > 0) lo -= 10; if (hi - lo < 40 && hi < 100) hi += 10; if (lo === 0 && hi === 100) break; }
  return [lo, hi];
}
const fmt = (n: number, d = 1) => n.toLocaleString('en-IN', { maximumFractionDigits: d });

/** Semi-circle gauge. Threshold arcs (red / amber / green zones) sit behind the value arc. */
export function ScoreGauge({ value, amber, green, label = 'score', max = 100 }: { value: number | null; amber?: number | null; green?: number | null; label?: string; max?: number }) {
  const cx = 100, cy = 98, r = 78;
  const pt = (p: number, rad = r) => { const a = Math.PI * (1 - clamp(p) / 100); return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; };
  const arc = (p0: number, p1: number, rad = r) => { const [x0, y0] = pt(p0, rad), [x1, y1] = pt(p1, rad); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${rad} ${rad} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
  const a = fin(amber) ? clamp(amber / max * 100) : null, g = fin(green) ? clamp(green / max * 100) : null;
  const zones = a != null && g != null ? [[0, a, 'var(--rk-red)'], [a, g, 'var(--rk-amber)'], [g, 100, 'var(--rk-green)']] as const : [[0, 100, 'var(--rk-track-strong)']] as const;
  const pct = value == null ? null : clamp(value / max * 100);
  const tone = pct == null ? 'var(--rk-muted)' : a != null && g != null ? (pct >= g ? 'var(--rk-green)' : pct >= a ? 'var(--rk-amber)' : 'var(--rk-red)') : 'var(--rk-accent)';
  return <svg className="rk-gauge" viewBox="0 0 200 122" role="img" aria-label={pct == null ? `No ${label} available` : `${label} ${fmt(value!, 1)} out of ${max}`}>
    {zones.map(([p0, p1, c], i) => <path key={i} d={arc(p0, p1)} stroke={c} className="rk-gauge-zone" fill="none" strokeWidth="11" strokeLinecap="butt" />)}
    {pct != null && <><path d={arc(0, Math.max(.4, pct), r - 15)} stroke={tone} fill="none" strokeWidth="9" strokeLinecap="round" /><circle cx={pt(pct, r - 15)[0]} cy={pt(pct, r - 15)[1]} r="6" fill="var(--rk-surface)" stroke={tone} strokeWidth="3" /></>}
    <g className="rk-gauge-ticks">{[0, 100].map(p => { const [x, y] = pt(p, r + 14); return <text key={p} x={x} y={y + 4} textAnchor={p === 0 ? 'start' : p === 100 ? 'end' : 'middle'}>{p / 100 * max}</text>; })}</g>
    <text x={cx} y={cy - 12} textAnchor="middle" className="rk-gauge-value">{value == null ? '—' : fmt(value, 1)}</text>
    <text x={cx} y={cy + 6} textAnchor="middle" className="rk-gauge-label">out of {max}</text>
  </svg>;
}

export interface DonutItem { id: string; label: string; value: number; color: string }
/** Ring chart with a centre figure. Segments are plain stroked circles so they print and theme cleanly. */
export function RingChart({ items, centre, caption, onSelect, active }: { items: DonutItem[]; centre: string; caption: string; onSelect?: (id: string) => void; active?: string }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  let acc = 0;
  return <svg className="rk-ring" viewBox="0 0 42 42" role="img" aria-label={`${caption}: ${items.map(i => `${i.label} ${i.value}`).join(', ')}`}>
    <circle cx="21" cy="21" r="15.915" className="rk-ring-track" fill="none" strokeWidth="5.2" />
    {total > 0 && items.filter(i => i.value > 0).map(i => {
      const len = i.value / total * 100, seg = <circle key={i.id} cx="21" cy="21" r="15.915" fill="none" stroke={i.color} strokeWidth={active === i.id ? 6.4 : 5.2} strokeDasharray={`${Math.max(0, len - (len < 100 ? .7 : 0))} ${100 - len + (len < 100 ? .7 : 0)}`} strokeDashoffset={25 - acc} className={onSelect ? 'rk-ring-seg is-click' : 'rk-ring-seg'} onClick={onSelect ? () => onSelect(i.id) : undefined}><title>{`${i.label}: ${i.value}`}</title></circle>;
      acc += len; return seg;
    })}
    <text x="21" y="21.6" textAnchor="middle" className="rk-ring-value">{centre}</text>
    <text x="21" y="28" textAnchor="middle" className="rk-ring-caption">{caption}</text>
  </svg>;
}

/** Histogram of scores in 10-point bins over the occupied range; bin colour follows the supplied thresholds. */
export function ScoreHistogram({ scores, amber, green, onBin }: { scores: number[]; amber?: number | null; green?: number | null; onBin?: (lo: number, hi: number) => void }) {
  const [d0, d1] = scoreDomain(scores, [amber, green]), count = (d1 - d0) / 10;
  const bins = Array.from({ length: count }, (_, i) => ({ lo: d0 + i * 10, hi: d0 + i * 10 + 10, n: 0 }));
  scores.forEach(v => { bins[Math.min(count - 1, Math.max(0, Math.floor((clamp(v) - d0) / 10)))].n++; });
  const top = Math.max(1, ...bins.map(b => b.n)), W = 420, H = 190, pad = { l: 8, r: 8, t: 46, b: 28 }, bw = (W - pad.l - pad.r) / count;
  const color = (lo: number) => fin(amber) && fin(green) ? (lo + 5 >= green ? 'var(--rk-green)' : lo + 5 >= amber ? 'var(--rk-amber)' : 'var(--rk-red)') : 'var(--rk-accent)';
  const x = (p: number) => pad.l + (p - d0) / (d1 - d0) * (W - pad.l - pad.r);
  return <svg className="rk-hist" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Score spread: ${bins.filter(b => b.n).map(b => `${b.n} between ${b.lo} and ${b.hi}`).join('; ') || 'no scores'}`}>
    <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="rk-axis-line" />
    {bins.map((b, i) => { const h = b.n / top * (H - pad.t - pad.b), bx = pad.l + i * bw + 4, by = H - pad.b - h;
      return <g key={i} className={onBin ? 'rk-bar is-click' : 'rk-bar'} onClick={onBin ? () => onBin(b.lo, b.hi) : undefined}><title>{`${b.n} ${b.n === 1 ? 'ward' : 'wards'} scoring ${b.lo}–${b.hi}`}</title>
        <rect x={bx} y={H - pad.b - (b.n ? Math.max(h, 4) : 3)} width={bw - 8} height={b.n ? Math.max(h, 4) : 3} rx="4" fill={b.n ? color(b.lo) : 'var(--rk-track-strong)'} />
        {b.n > 0 && <text x={bx + (bw - 8) / 2} y={by - 6} textAnchor="middle" className="rk-bar-n">{b.n}</text>}
        <text x={bx + (bw - 8) / 2} y={H - 9} textAnchor="middle" className="rk-axis-text">{b.lo}–{b.hi}</text></g>; })}
    {[amber, green].filter(fin).map((t, i) => <g key={i}><line x1={x(t)} x2={x(t)} y1={pad.t - 26} y2={H - pad.b} className="rk-threshold" /><text x={x(t)} y={pad.t - 31} textAnchor="middle" className="rk-threshold-text">{t === amber ? `Amber ${t}` : `Green ${t}`}</text></g>)}
  </svg>;
}

/** Track with one dot per ward and a marker for the average. `domain` keeps several strips on one shared scale. */
export function ScoreStrip({ scores, average, tone = 'var(--rk-accent)', domain = [0, 100] }: { scores: number[]; average: number | null; tone?: string; domain?: [number, number] }) {
  const sorted = [...scores].sort((a, b) => a - b), lo = sorted[0], hi = sorted[sorted.length - 1], [d0, d1] = domain;
  const pos = (v: number) => `${clamp((v - d0) / (d1 - d0) * 100)}%`;
  return <div className="rk-strip" role="img" aria-label={scores.length ? `${scores.length} ward scores from ${fmt(lo, 1)} to ${fmt(hi, 1)}${average != null ? `, average ${fmt(average, 1)}` : ''}` : 'No assessed ward scores'}>
    {scores.length > 1 && <i className="rk-strip-range" style={{ left: pos(lo), width: `${clamp((hi - lo) / (d1 - d0) * 100)}%`, background: tone }} />}
    {scores.map((v, i) => <b key={i} className="rk-strip-dot" style={{ left: pos(v), background: tone }} title={fmt(v, 1)} />)}
    {average != null && <u className="rk-strip-avg" style={{ left: pos(average) }}><span>{fmt(average, 1)}</span></u>}
  </div>;
}

/** Solid horizontal bars from zero with a value label, optional rank badge and one dashed reference line (e.g. city average). */
export function BarChart({ rows, max, reference, referenceLabel = 'Average', axis = true, onSelect }: { rows: { id: string; label: string; value: number | null; note?: string; color: string; rank?: number }[]; max: number; reference?: number | null; referenceLabel?: string; axis?: boolean; onSelect?: (id: string) => void }) {
  const ticks = Array.from({ length: Math.floor(max / 10) + 1 }, (_, i) => i * 10);
  const ref = fin(reference) ? clamp(reference / max * 100) : null;
  return <div className="rk-bars" role="list">
    {axis && <div className="rk-bars-axis" aria-hidden="true"><span /><div>{ticks.map(t => <em key={t} style={{ left: `${t / max * 100}%` }}>{t}</em>)}</div><span /></div>}
    {rows.map(r => { const w = r.value == null ? 0 : clamp(r.value / max * 100);
      const body = <>
        <span className="rk-bars-label"><i>{r.rank ?? '–'}</i><span><b>{r.label}</b>{r.note && <small>{r.note}</small>}</span></span>
        <span className="rk-bars-track"><i style={{ width: `${w}%`, background: r.color }} />{ref != null && <u style={{ left: `${ref}%` }} />}</span>
        <span className="rk-bars-value">{r.value == null ? '—' : fmt(r.value, 1)}</span></>;
      return <div role="listitem" key={r.id}>{onSelect ? <button type="button" onClick={() => onSelect(r.id)} aria-label={`Open ${r.label}`}>{body}</button> : <div>{body}</div>}</div>; })}
    {ref != null && <p className="rk-bars-key"><u />{referenceLabel} {fmt(reference!, 1)}</p>}
  </div>;
}

/** Stacked horizontal bar for part-to-whole flows. Segments with no value are skipped. */
export function StackBar({ parts, unit = '', onSelect }: { parts: { id: string; label: string; value: number | null; color: string }[]; unit?: string; onSelect?: (id: string) => void }) {
  const live = parts.filter(p => fin(p.value) && p.value > 0), total = live.reduce((s, p) => s + p.value!, 0);
  if (!total) return <div className="rk-stack rk-stack-empty" role="img" aria-label="No quantities recorded" />;
  return <div className="rk-stack" role="img" aria-label={live.map(p => `${p.label} ${fmt(p.value!, 1)} ${unit}`).join(', ')}>
    {live.map(p => <span key={p.id} className={onSelect ? 'is-click' : ''} style={{ width: `${p.value! / total * 100}%`, background: p.color }} title={`${p.label}: ${fmt(p.value!, 1)} ${unit} (${fmt(p.value! / total * 100, 1)}%)`} onClick={onSelect ? () => onSelect(p.id) : undefined} />)}
  </div>;
}

/** Horizontal lollipop list: label · bar-to-value · figure. Handy for rankings of zones, wards or plants. */
export function LollipopList({ rows, max = 100, onSelect, empty = 'Nothing to compare yet.' }: { rows: { id: string; label: string; value: number | null; display?: string; note?: string; color?: string; badge?: React.ReactNode }[]; max?: number; onSelect?: (id: string) => void; empty?: string }) {
  if (!rows.length) return <p className="rk-empty">{empty}</p>;
  return <ol className="rk-lollipops">{rows.map(r => { const w = r.value == null ? 0 : clamp(r.value / max * 100); const body = <>
    <span className="rk-lp-label"><b>{r.label}</b>{r.note && <small>{r.note}</small>}</span>
    <span className="rk-lp-track"><i style={{ width: `${w}%`, background: r.color || 'var(--rk-accent)' }} /><u style={{ left: `${w}%`, background: r.color || 'var(--rk-accent)' }} /></span>
    <span className="rk-lp-value">{r.display ?? (r.value == null ? '—' : fmt(r.value, 1))}</span></>;
    return <li key={r.id}>{onSelect ? <button type="button" onClick={() => onSelect(r.id)}>{body}</button> : <div>{body}</div>}</li>; })}</ol>;
}

/** One solid column per ward, best to worst, coloured by performance band, with the band thresholds drawn across. */
export function WardLeague({ wards, amber, green, selected, onSelect }: { wards: { id: string; name: string; zone?: string; rank: number | null; score: number | null; color: string }[]; amber?: number | null; green?: number | null; selected?: string; onSelect?: (id: string) => void }) {
  const scored = wards.filter(w => fin(w.score)), [d0, d1] = scoreDomain(scored.map(w => w.score as number), [amber, green]);
  const W = 960, H = 250, pad = { l: 34, r: 12, t: 14, b: 30 }, n = Math.max(1, wards.length), slot = (W - pad.l - pad.r) / n, bw = Math.max(3, Math.min(30, slot - 3));
  const y = (v: number) => pad.t + (1 - (clamp(v, d0, d1) - d0) / (d1 - d0)) * (H - pad.t - pad.b);
  const ticks = Array.from({ length: (d1 - d0) / 10 + 1 }, (_, i) => d0 + i * 10), step = Math.ceil(n / 12);
  return <svg className="rk-league" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scores of ${scored.length} wards from highest to lowest`}>
    {ticks.map(t => <g key={t}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="rk-axis-line" /><text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="rk-axis-text">{t}</text></g>)}
    {wards.map((w, i) => { const x = pad.l + i * slot + (slot - bw) / 2, top = fin(w.score) ? y(w.score) : H - pad.b - 3, on = selected === w.id;
      return <g key={w.id} className={onSelect ? 'rk-bar is-click' : 'rk-bar'} onClick={onSelect ? () => onSelect(w.id) : undefined}><title>{`${w.rank ? `#${w.rank} ` : ''}${w.name}${w.zone ? ` · ${w.zone}` : ''}: ${fin(w.score) ? fmt(w.score, 1) : 'not assessed'}`}</title>
        <rect x={x - 1} y={pad.t} width={bw + 2} height={H - pad.t - pad.b} fill="transparent" />
        <rect x={x} y={top} width={bw} height={H - pad.b - top} rx={Math.min(4, bw / 2)} fill={fin(w.score) ? w.color : 'var(--rk-track-strong)'} stroke={on ? 'var(--rk-ink)' : 'none'} strokeWidth="2" />
        {i % step === 0 && <text x={x + bw / 2} y={H - 10} textAnchor="middle" className="rk-axis-text">{w.rank ? `#${w.rank}` : '–'}</text>}</g>; })}
    {[[amber, 'Needs attention from'], [green, 'On track from']].map(([t, l]) => fin(t) && <g key={String(l)}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="rk-threshold" /><text x={W - pad.r} y={y(t) - 5} textAnchor="end" className="rk-threshold-text">{`${l} ${t}`}</text></g>)}
  </svg>;
}

/** Flat bullet meter: red / amber / green zones on a 0–100 track with a marker at the value. */
export function ScoreMeter({ value, amber, green }: { value: number; amber?: number | null; green?: number | null }) {
  const v = clamp(value), a = fin(amber) ? clamp(amber) : null, g = fin(green) ? clamp(green) : null, zoned = a != null && g != null;
  return <div className="rk-meter" role="img" aria-label={`${fmt(value, 1)} out of 100`}>
    <div className="rk-meter-track">{zoned ? <><i style={{ width: `${a}%`, background: 'var(--rk-red)' }} /><i style={{ width: `${g! - a!}%`, background: 'var(--rk-amber)' }} /><i style={{ width: `${100 - g!}%`, background: 'var(--rk-green)' }} /></> : <i style={{ width: '100%', background: 'var(--rk-track-strong)' }} />}</div>
    <b style={{ left: `${v}%` }} />
    <div className="rk-meter-scale"><span>0</span>{zoned && <><span style={{ left: `${a}%` }}>{amber}</span><span style={{ left: `${g}%` }}>{green}</span></>}<span>100</span></div>
  </div>;
}
