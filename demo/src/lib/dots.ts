import type { DotState } from '../components/map/AssetMap';
import type { Inspection, ReportStatus } from '../types';

/** Map dot state from an asset's latest submitted report. Fixed (Action taken) shows as clean. */
export function dotState(latest: Inspection | undefined): DotState {
  if (!latest) return 'notVisited';
  const s: ReportStatus = latest.status;
  if (s === 'cleaned' || s === 'action_taken') return 'clean';
  if (s === 'pending_review') return 'pending';
  return 'notClean';
}

/** Latest submitted report per asset. */
export function latestByAsset(inspections: Inspection[]): Map<string, Inspection> {
  const out = new Map<string, Inspection>();
  for (const i of inspections) {
    const cur = out.get(i.assetId);
    if (!cur || i.at.d < cur.at.d || (i.at.d === cur.at.d && i.at.m > cur.at.m)) out.set(i.assetId, i);
  }
  return out;
}
