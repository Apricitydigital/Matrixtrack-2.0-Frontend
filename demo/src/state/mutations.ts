// Demo-only changes made by the ULB officer during a visit.
// The data module is imported lazily so the Welcome screen stays light.
// They update the in-memory demo data (never a server, never storage), so every page
// in this visit agrees: dashboards, records lists, report pages and timelines. A reload resets them.

import type { Action, DemoTime, Inspection } from '../types';

/** Daroga daily target %, as set by "Update target". Default matches the real product (20%). */
let targetPct = 20;
export const DEFAULT_TARGET_PCT = 20;
export const getTargetPct = () => targetPct;
export const setTargetPctValue = (p: number) => {
  targetPct = p;
};

/** Inspection ids marked Action required in this visit. */
export const markedThisVisit = new Set<string>();

/** Current IST time as a DemoTime (today). */
function nowDemoTime(): DemoTime {
  const ist = new Date(Date.now() + 330 * 60_000);
  return { d: 0, m: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
}

/** The ULB officer acting in the demo. */
export const DEMO_ULB_OFFICER = 'ulb-0001';

/** IEC officer for a zone (one per zone, numbered like the zone). */
export const iecForZone = (zoneN: number) => `iec-${String(zoneN).padStart(4, '0')}`;

/**
 * ULB officer marks a rejected (Not cleaned) report as Action required.
 * The case goes to the zone's IEC officer queue.
 */
export async function markActionRequired(inspectionId: string): Promise<Action | null> {
  const { loadActions, loadInspections, summary, zoneById } = await import('../data');
  const [inspections, actions] = await Promise.all([loadInspections(), loadActions()]);
  const insp: Inspection | undefined = inspections.find((i) => i.id === inspectionId);
  if (!insp || insp.status !== 'not_cleaned') return null;

  const action: Action = {
    id: `ACT-D${String(markedThisVisit.size + 1).padStart(3, '0')}`,
    inspectionId: insp.id,
    wardId: insp.wardId,
    zoneId: insp.zoneId,
    module: insp.module,
    stage: 'action_required',
    raisedBy: DEMO_ULB_OFFICER,
    iecOfficerId: iecForZone(zoneById.get(insp.zoneId)!.n),
    events: [{ type: 'raised', at: nowDemoTime(), byId: DEMO_ULB_OFFICER }],
  };
  actions.push(action);
  insp.status = 'action_required';
  insp.actionId = action.id;
  markedThisVisit.add(insp.id);

  // Keep the summary totals in step with the records.
  const row = summary.wardModules.find((r) => r.wardId === insp.wardId && r.module === insp.module);
  if (row) {
    row.status.not_cleaned -= 1;
    row.status.action_required += 1;
    row.actionsRaised += 1;
  }
  return action;
}
