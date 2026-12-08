// Compact tuple encoding for the larger demo data files.
// Used by scripts/generate-demo-data.ts (encode) and the app (decode).

import {
  AI_VERDICTS,
  MODULE_IDS,
  REPORT_STATUSES,
  WORKER_ROLES,
  type AiCounts,
  type Asset,
  type AttendanceRecord,
  type Beat,
  type Inspection,
  type StatusCounts,
  type SubmittedStatus,
  type WardModuleRow,
  type WardModuleSummary,
  type Worker,
} from '../types';

// ---------- Summary rows (ward × module) ----------

const SUBMITTED: readonly SubmittedStatus[] = REPORT_STATUSES;

export function encodeWardModule(r: WardModuleSummary): WardModuleRow {
  return [
    r.wardId,
    MODULE_IDS.indexOf(r.module),
    r.assets,
    r.target,
    r.received,
    r.uniqueInspected,
    ...SUBMITTED.map((s) => r.status[s]),
    ...AI_VERDICTS.map((v) => r.aiPending[v]),
    r.siSampleTarget,
    r.siReviewed,
    r.actionsRaised,
    r.actionsTaken,
  ];
}

export function decodeWardModule(row: WardModuleRow, wardZone: Map<string, string>): WardModuleSummary {
  const n = row.slice(1) as number[];
  const wardId = row[0] as string;
  let i = 5;
  const status = {} as StatusCounts;
  for (const s of SUBMITTED) status[s] = n[i++];
  const aiPending = {} as AiCounts;
  for (const v of AI_VERDICTS) aiPending[v] = n[i++];
  return {
    wardId,
    zoneId: wardZone.get(wardId) ?? '',
    module: MODULE_IDS[n[0]],
    assets: n[1],
    target: n[2],
    received: n[3],
    uniqueInspected: n[4],
    status,
    aiPending,
    siSampleTarget: n[i++],
    siReviewed: n[i++],
    actionsRaised: n[i++],
    actionsTaken: n[i++],
  };
}

// ---------- Assets ----------
// [id, code, moduleIdx, beatId, x, y]
export type AssetRow = [string, string, number, string, number, number];

export function encodeAsset(a: Asset): AssetRow {
  return [a.id, a.code, MODULE_IDS.indexOf(a.module), a.beatId, a.pos.x, a.pos.y];
}

export function decodeAsset(r: AssetRow, beats: Map<string, Beat>): Asset {
  const beat = beats.get(r[3]);
  if (!beat) throw new Error(`Unknown beat ${r[3]}`);
  return {
    id: r[0],
    code: r[1],
    module: MODULE_IDS[r[2]],
    beatId: beat.id,
    wardId: beat.wardId,
    zoneId: beat.zoneId,
    pos: { x: r[4], y: r[5] },
  };
}

// ---------- Inspections ----------
// [id, assetId, d, m, photoCount, statusIdx, aiIdx, aiConfPct(-1 = none),
//  siId|"", siInSample(0/1), siD, siM, actionId|"", dx, dy]
export type InspectionRow = [
  string, string, number, number, number, number, number, number,
  string, number, number, number, string, number, number,
];

export function encodeInspection(i: Inspection, asset: Asset): InspectionRow {
  return [
    i.id,
    i.assetId,
    i.at.d,
    i.at.m,
    i.photoCount,
    REPORT_STATUSES.indexOf(i.status),
    AI_VERDICTS.indexOf(i.ai.verdict),
    i.ai.confidence === null ? -1 : Math.round(i.ai.confidence * 100),
    i.si?.siId ?? '',
    i.si?.inSample ? 1 : 0,
    i.si?.at.d ?? 0,
    i.si?.at.m ?? 0,
    i.actionId ?? '',
    i.pos.x - asset.pos.x,
    i.pos.y - asset.pos.y,
  ];
}

export function decodeInspection(
  r: InspectionRow,
  assets: Map<string, Asset>,
  beats: Map<string, Beat>,
): Inspection {
  const asset = assets.get(r[1]);
  if (!asset) throw new Error(`Unknown asset ${r[1]}`);
  const beat = beats.get(asset.beatId)!;
  return {
    id: r[0],
    assetId: asset.id,
    module: asset.module,
    beatId: asset.beatId,
    wardId: asset.wardId,
    zoneId: asset.zoneId,
    darogaId: beat.darogaId,
    at: { d: r[2], m: r[3] },
    pos: { x: asset.pos.x + r[13], y: asset.pos.y + r[14] },
    photoCount: r[4],
    status: REPORT_STATUSES[r[5]],
    ai: { verdict: AI_VERDICTS[r[6]], confidence: r[7] < 0 ? null : r[7] / 100 },
    si: r[8]
      ? { siId: r[8], inSample: r[9] === 1, result: REPORT_STATUSES[r[5]] === 'cleaned' ? 'cleaned' : 'not_cleaned', at: { d: r[10], m: r[11] } }
      : null,
    actionId: r[12] || null,
  };
}

// ---------- Workers ----------
// [id, roleIdx, n, zoneId|"", wardId|"", crewOf|""]
export type WorkerRow = [string, number, number, string, string, string];

export function encodeWorker(w: Worker): WorkerRow {
  return [w.id, WORKER_ROLES.indexOf(w.role), w.n, w.zoneId ?? '', w.wardId ?? '', w.crewOf ?? ''];
}

export function decodeWorker(r: WorkerRow): Worker {
  return {
    id: r[0],
    role: WORKER_ROLES[r[1]],
    n: r[2],
    zoneId: r[3] || null,
    wardId: r[4] || null,
    crewOf: r[5] || null,
  };
}

// ---------- Attendance (today) ----------
// [workerId, present(0/1), m, method(0 self / 1 crew), markedBy|"", insideGeofence(0/1)]
export type AttendanceRow = [string, number, number, number, string, number];

export function encodeAttendance(a: AttendanceRecord): AttendanceRow {
  if (!a.punch) return [a.workerId, 0, 0, 0, '', 0];
  return [
    a.workerId,
    1,
    a.punch.m,
    a.punch.method === 'face_crew' ? 1 : 0,
    a.punch.markedBy ?? '',
    a.punch.insideGeofence ? 1 : 0,
  ];
}

export function decodeAttendance(r: AttendanceRow): AttendanceRecord {
  if (r[1] === 0) return { workerId: r[0], status: 'absent', punch: null };
  return {
    workerId: r[0],
    status: 'present',
    punch: {
      m: r[2],
      method: r[3] === 1 ? 'face_crew' : 'face_self',
      markedBy: r[4] || null,
      insideGeofence: r[5] === 1,
    },
  };
}
