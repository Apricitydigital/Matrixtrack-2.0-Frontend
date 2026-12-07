// "Proof behind every number": every dashboard figure links to /records with a filter.
// The same filter logic is used to build the link and to list the records,
// so the count on the records page always equals the number that was clicked.

import {
  AI_VERDICTS,
  MODULE_IDS,
  REPORT_STATUSES,
  type Action,
  type ActionStage,
  type AiVerdict,
  type Asset,
  type Inspection,
  type ModuleId,
  type ReportStatus,
} from '../types';

export type RecordView = 'inspections' | 'assets' | 'actions';

export interface RecordFilter {
  view: RecordView;
  zone?: string;
  ward?: string;
  module?: ModuleId;
  /** Inspections: official statuses to include. */
  status?: ReportStatus[];
  /** Inspections: AI suggestion (used with pending review). */
  ai?: AiVerdict;
  /** Inspections: only reports reviewed by an SI. */
  si?: 'reviewed';
  /** Assets: inspected in the window or not. */
  inspected?: 'yes' | 'no';
  /** Actions: stages to include. */
  stage?: ActionStage[];
}

export const SUBMITTED: ReportStatus[] = [...REPORT_STATUSES];
const STAGES: ActionStage[] = ['action_required', 'evidence_submitted', 'action_taken', 'escalated'];

export function recordsLink(f: Partial<RecordFilter> & { view?: RecordView }): string {
  const p = new URLSearchParams();
  const view = f.view ?? 'inspections';
  if (view !== 'inspections') p.set('view', view);
  if (f.zone) p.set('zone', f.zone);
  if (f.ward) p.set('ward', f.ward);
  if (f.module) p.set('module', f.module);
  if (f.status?.length) p.set('status', f.status.join(','));
  if (f.ai) p.set('ai', f.ai);
  if (f.si) p.set('si', f.si);
  if (f.inspected) p.set('inspected', f.inspected);
  if (f.stage?.length) p.set('stage', f.stage.join(','));
  const q = p.toString();
  return q ? `/records?${q}` : '/records';
}

export function parseFilter(p: URLSearchParams): RecordFilter {
  const list = <T extends string>(v: string | null, allowed: readonly T[]) =>
    v ? (v.split(',').filter((x) => (allowed as readonly string[]).includes(x)) as T[]) : undefined;
  const view = p.get('view');
  const module = p.get('module');
  const ai = p.get('ai');
  const inspected = p.get('inspected');
  return {
    view: view === 'assets' || view === 'actions' ? view : 'inspections',
    zone: p.get('zone') ?? undefined,
    ward: p.get('ward') ?? undefined,
    module: module && (MODULE_IDS as readonly string[]).includes(module) ? (module as ModuleId) : undefined,
    status: list(p.get('status'), REPORT_STATUSES),
    ai: ai && (AI_VERDICTS as readonly string[]).includes(ai) ? (ai as AiVerdict) : undefined,
    si: p.get('si') === 'reviewed' ? 'reviewed' : undefined,
    inspected: inspected === 'yes' || inspected === 'no' ? inspected : undefined,
    stage: list(p.get('stage'), STAGES),
  };
}

const placeMatch = (f: RecordFilter, x: { zoneId: string; wardId: string; module: ModuleId }) =>
  (!f.zone || x.zoneId === f.zone) && (!f.ward || x.wardId === f.ward) && (!f.module || x.module === f.module);

export function filterInspections(list: Inspection[], f: RecordFilter): Inspection[] {
  return list.filter(
    (i) =>
      placeMatch(f, i) &&
      (!f.status || f.status.includes(i.status)) &&
      (!f.ai || i.ai.verdict === f.ai) &&
      (!f.si || i.si !== null),
  );
}

/** Assets, optionally split by whether they were inspected (submitted report) in the window. */
export function filterAssets(list: Asset[], inspections: Inspection[], f: RecordFilter): Asset[] {
  const seen = new Set(inspections.map((i) => i.assetId));
  return list.filter(
    (a) =>
      placeMatch(f, a) &&
      (!f.inspected || (f.inspected === 'yes' ? seen.has(a.id) : !seen.has(a.id))),
  );
}

export function filterActions(list: Action[], f: RecordFilter): Action[] {
  return list.filter((a) => placeMatch(f, a) && (!f.stage || f.stage.includes(a.stage)));
}
