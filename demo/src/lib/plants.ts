import type { MaterialKey, Plant } from '../types';

export interface PlantTotals {
  receivedMt: number;
  recoveredMt: number;
  rejectMt: number;
  /** Received − recovered − reject, on reported days. */
  lossMt: number;
  reportedDays: number;
  days: number;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Totals over the last `days` complete days (d = 1..days). Unreported days add nothing and count as gaps. */
export function plantTotals(p: Plant, days: number): PlantTotals {
  let rec = 0, recov = 0, rej = 0, reported = 0;
  for (const day of p.days) {
    if (day.d > days || !day.reported) continue;
    reported++;
    rec += day.receivedMt;
    recov += day.recoveredMt;
    rej += day.rejectMt;
  }
  return { receivedMt: r1(rec), recoveredMt: r1(recov), rejectMt: r1(rej), lossMt: r1(rec - recov - rej), reportedDays: reported, days };
}

export function sumTotals(list: PlantTotals[]): PlantTotals {
  return list.reduce(
    (a, b) => ({
      receivedMt: r1(a.receivedMt + b.receivedMt),
      recoveredMt: r1(a.recoveredMt + b.recoveredMt),
      rejectMt: r1(a.rejectMt + b.rejectMt),
      lossMt: r1(a.lossMt + b.lossMt),
      reportedDays: a.reportedDays + b.reportedDays,
      days: a.days + b.days,
    }),
    { receivedMt: 0, recoveredMt: 0, rejectMt: 0, lossMt: 0, reportedDays: 0, days: 0 },
  );
}

/** Daily network totals; null on days when no plant reported. */
export function dailySeries(plants: Plant[], days: number) {
  const out: { d: number; received: number | null; recovered: number | null }[] = [];
  for (let d = days; d >= 1; d--) {
    const rows = plants.map((p) => p.days.find((x) => x.d === d)!).filter((x) => x.reported);
    out.push(
      rows.length
        ? { d, received: r1(rows.reduce((s, x) => s + x.receivedMt, 0)), recovered: r1(rows.reduce((s, x) => s + x.recoveredMt, 0)) }
        : { d, received: null, recovered: null },
    );
  }
  return out;
}

/** Recovered quantity by material across plants. */
export function materialMix(plants: Plant[], days: number) {
  const m = new Map<MaterialKey, number>();
  for (const p of plants) {
    const recovered = plantTotals(p, days).recoveredMt;
    for (const { key, share } of p.materials) m.set(key, (m.get(key) ?? 0) + recovered * share);
  }
  return [...m.entries()].map(([key, mt]) => ({ key, mt: r1(mt) })).sort((a, b) => b.mt - a.mt);
}
