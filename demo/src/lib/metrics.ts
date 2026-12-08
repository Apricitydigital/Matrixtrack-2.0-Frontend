// Aggregations over the ward × module summary. Pure functions, no React.

import { MODULE_IDS, type AiCounts, type ModuleId, type StatusCounts, type WardModuleSummary } from '../types';
import { summary, wards, zones } from '../data';
import { DEFAULT_TARGET_PCT, getTargetPct } from '../state/mutations';

export interface Totals {
  assets: number;
  target: number;
  received: number;
  uniqueInspected: number;
  status: StatusCounts;
  aiPending: AiCounts;
  siSampleTarget: number;
  siReviewed: number;
  actionsRaised: number;
  actionsTaken: number;
}

export function sumRows(rows: WardModuleSummary[]): Totals {
  const t: Totals = {
    assets: 0,
    target: 0,
    received: 0,
    uniqueInspected: 0,
    status: { pending_review: 0, cleaned: 0, not_cleaned: 0, action_required: 0, action_taken: 0, escalated: 0 },
    aiPending: { clean: 0, not_cleaned: 0, unable_to_assess: 0, awaiting: 0 },
    siSampleTarget: 0,
    siReviewed: 0,
    actionsRaised: 0,
    actionsTaken: 0,
  };
  // Targets scale with the Daroga target % ("Update target" on the ULB page). Rounded per row so totals add up.
  const f = getTargetPct() / DEFAULT_TARGET_PCT;
  for (const r of rows) {
    t.assets += r.assets;
    t.target += f === 1 ? r.target : Math.round(r.target * f);
    t.received += r.received;
    t.uniqueInspected += r.uniqueInspected;
    t.siSampleTarget += r.siSampleTarget;
    t.siReviewed += r.siReviewed;
    t.actionsRaised += r.actionsRaised;
    t.actionsTaken += r.actionsTaken;
    for (const k of Object.keys(t.status) as (keyof StatusCounts)[]) t.status[k] += r.status[k];
    for (const k of Object.keys(t.aiPending) as (keyof AiCounts)[]) t.aiPending[k] += r.aiPending[k];
  }
  return t;
}

export interface Scope {
  zoneId?: string;
  wardId?: string;
  module?: ModuleId;
}

export function totalsFor(scope: Scope = {}): Totals {
  return sumRows(
    summary.wardModules.filter(
      (r) =>
        (!scope.zoneId || r.zoneId === scope.zoneId) &&
        (!scope.wardId || r.wardId === scope.wardId) &&
        (!scope.module || r.module === scope.module),
    ),
  );
}

// ---------- Cleanliness ----------
// As in the real product: each inspected place counts by its SI decision or, while SI review is
// pending, by the AI check. "Unable to assess" has no result. Official SI counts stay separate.
// SI "not clean" includes reports later fixed (Action taken): they were not clean when checked.

export const FOUND_NOT_CLEAN = ['not_cleaned', 'action_required', 'action_taken', 'escalated'] as const;

export function cleanCounts(t: Totals) {
  const siClean = t.status.cleaned;
  const siNot = t.siReviewed - t.status.cleaned;
  const aiClean = t.aiPending.clean;
  const aiNot = t.aiPending.not_cleaned;
  return { siClean, siNot, aiClean, aiNot, clean: siClean + aiClean, notClean: siNot + aiNot, analysing: t.aiPending.awaiting };
}
/** Places with a clean / not clean result. */
export const withResult = (t: Totals) => {
  const c = cleanCounts(t);
  return c.clean + c.notClean;
};
export const cleanRate = (t: Totals) => (withResult(t) ? (cleanCounts(t).clean / withResult(t)) * 100 : 0);

/** Wards with their cleanliness rate, least clean first. */
export function wardsByCleanliness(scope: { zoneId?: string } = {}) {
  return wards
    .filter((w) => !scope.zoneId || w.zoneId === scope.zoneId)
    .map((w) => {
      const tot = totalsFor({ wardId: w.id });
      return { ward: w, totals: tot, rate: cleanRate(tot) };
    })
    .sort((a, b) => a.rate - b.rate || b.totals.siReviewed - a.totals.siReviewed);
}

/** Reports still with the ULB officer / IEC officer (not yet closed). */
export const openActions = (t: Totals) => t.status.action_required + t.status.escalated;
export const needsAction = (t: Totals) => t.status.not_cleaned + t.status.action_required + t.status.escalated;
export const stillNeeded = (t: Totals) => Math.max(0, t.target - t.received);

export function attendanceFor(scope: { zoneId?: string; wardId?: string } = {}) {
  const rows = summary.attendance.filter(
    (a) => (!scope.zoneId || a.zoneId === scope.zoneId) && (!scope.wardId || a.wardId === scope.wardId),
  );
  const res = rows.reduce((acc, a) => ({ total: acc.total + a.total, present: acc.present + a.present }), {
    total: 0,
    present: 0,
  });
  if (!scope.zoneId && !scope.wardId) {
    res.total += summary.attendanceCityLevel.total;
    res.present += summary.attendanceCityLevel.present;
  }
  return { ...res, absent: res.total - res.present };
}

export function zoneScoreAverage(zoneId: string): number {
  const list = wards.filter((w) => w.zoneId === zoneId);
  return list.reduce((a, w) => a + w.score, 0) / Math.max(1, list.length);
}

export const moduleTotals = () => MODULE_IDS.map((m) => ({ module: m, totals: totalsFor({ module: m }) }));
export const zoneTotals = (module?: ModuleId) => zones.map((z) => ({ zone: z, totals: totalsFor({ zoneId: z.id, module }) }));
export const rankedWards = () => [...wards].sort((a, b) => a.rank - b.rank);
