// Generates deterministic demo data for one city: "Demo Nagar Nigam" (default) or a picker city.
// Run with: npm run data (all cities), or: tsx scripts/generate-demo-data.ts <cityId>
//
// Output (api-data/<cityId>/, served only to logged-in users by app/api/demo/data):
//   city.json      zones, wards, beats, rules           (loaded eagerly, small)
//   summary.json   window totals per ward × module      (loaded eagerly, small)
//   assets.json, inspections.json, actions.json, workers.json,
//   attendance-today.json, history.json, plants.json   (loaded lazily on drill-down pages)
//
// All figures are invented. For a picker city only the ward numbers, ward names and (Patna) zone
// grouping are real (scripts/cities.ts); sizes scale with the ward count at the demo city's density.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRng } from './lib/rng';
import { CITY_SOURCES, type Name } from './cities';
import {
  encodeAsset,
  encodeAttendance,
  encodeInspection,
  encodeWardModule,
  encodeWorker,
} from '../src/data/codec';
import {
  AI_VERDICTS,
  MODULE_IDS,
  type Action,
  type ActionEvent,
  type AiCounts,
  type AiVerdict,
  type Asset,
  type AttendanceRecord,
  type Beat,
  type City,
  type DailyTotal,
  type DemoTime,
  type EvidenceCard,
  type Inspection,
  type ModuleId,
  type Plant,
  type ReportStatus,
  type StatusCounts,
  type SummaryFile,
  type Ward,
  type WardAttendance,
  type WardHistory,
  type WardModuleSummary,
  type Worker,
  type Zone,
} from '../src/types';

// ---------- City plan ----------

type PlanZone = { name?: Name; wards: { no: number; name?: string }[] };
const cityId = process.argv[2] ?? 'demo';
const source = CITY_SOURCES.find((c) => c.id === cityId);
if (cityId !== 'demo' && !source) throw new Error(`Unknown city ${cityId}`);

let planZones: PlanZone[];
if (!source) {
  let no = 0;
  planZones = [7, 7, 7, 6, 6, 7].map((count) => ({ wards: Array.from({ length: count }, () => ({ no: ++no })) }));
} else if (source.zones) {
  planZones = source.zones.map((z) => ({ name: z.name, wards: z.wards.map((no) => ({ no })) }));
} else {
  // Illustrative grouping: split the wards in number order into near-equal zones.
  const list = source.wards.map(([no, name]) => ({ no, name }));
  const z = source.zoneCount!;
  let at = 0;
  planZones = Array.from({ length: z }, (_, i) => {
    const size = Math.floor(list.length / z) + (i < list.length % z ? 1 : 0);
    return { wards: list.slice(at, (at += size)) };
  });
}
const WARD_COUNT = planZones.reduce((a, z) => a + z.wards.length, 0);
const wardNos = planZones.flatMap((z) => z.wards.map((w) => w.no));
if (new Set(wardNos).size !== WARD_COUNT || (source && WARD_COUNT !== source.wards.length)) throw new Error(`Ward list mismatch for ${cityId}`);

const rng = createRng(source?.seed ?? 20261113);
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'api-data', cityId);

// ---------- Settings ----------

const WINDOW_DAYS = 7; // inspection window = last 7 complete days (d = 1..7)
const HISTORY_DAYS = 90;
const NOW_M = 9 * 60; // data is "as of 09:00 IST today"
const GRID_COLS = Math.round(Math.sqrt(WARD_COUNT * 1.6)); // demo: 40 wards -> 8 x 5
const GRID_ROWS = Math.ceil(WARD_COUNT / GRID_COLS);
const CELL = 1000; // metres per ward cell
const SCALE = WARD_COUNT / 40; // sizes follow the demo city's density per ward
const ASSETS_PER_WARD = 1500 / 40;
const TARGET_WORKERS = Math.round(1800 * SCALE);

const MODULE_SHARE: Record<ModuleId, number> = {
  sweeping: 0.43,
  litter_bins: 0.28,
  toilet: 0.06,
  nala: 0.09,
  ctu_gvp: 0.14,
};
const MODULE_PREFIX: Record<ModuleId, string> = {
  sweeping: 'RD',
  litter_bins: 'BIN',
  toilet: 'TB',
  nala: 'DR',
  ctu_gvp: 'GVP',
};

const city: City = {
  id: `${source ? cityId : 'demo'}-nagar-nigam`,
  windowDays: WINDOW_DAYS,
  historyDays: HISTORY_DAYS,
  rules: { darogaDailyTargetPct: 20, siSamplePct: 10, escalateAfterDays: 3 },
  size: { w: GRID_COLS * CELL, h: GRID_ROWS * CELL },
  wardCell: CELL,
};

// ---------- Time helpers ----------
// Absolute minutes relative to midnight today (negative = past).
const abs = (t: DemoTime) => -t.d * 1440 + t.m;
const rel = (T: number): DemoTime => {
  const d = -Math.floor(T / 1440);
  return { d, m: Math.round(T + d * 1440) };
};
const NOW = NOW_M;
/** Move an office-side event (SI review, ULB/IEC action) into working hours, 08:00–19:30 IST. No RNG use. */
const workHours = (T: number): number => {
  const t = rel(T);
  if (t.m < 8 * 60) return T + (8 * 60 - t.m) + (t.m % 90);
  if (t.m > 19 * 60 + 30) return T + (1440 - t.m) + 8 * 60 + (t.m % 90);
  return T;
};

const pad = (n: number, w: number) => String(n).padStart(w, '0');
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---------- Zones, wards, beats ----------

// Snake through the grid so each zone is a contiguous block of cells.
const cells: { col: number; row: number }[] = [];
for (let row = 0; row < GRID_ROWS; row++) {
  for (let i = 0; i < GRID_COLS; i++) {
    cells.push({ col: row % 2 === 0 ? i : GRID_COLS - 1 - i, row });
  }
}

const zones: Zone[] = [];
const wards: Ward[] = [];
/** Ward "health" 0..1 drives every derived figure; a few wards are deliberately weak. */
const health = new Map<string, number>();
// Weak wards by position in the list: the demo's 9, 23, 31, 38, repeated every 40 wards (~10%).
const isRedWard = (seq: number) => [9, 23, 31, 38].includes(((seq - 1) % 40) + 1);

let cellIdx = 0;
planZones.forEach((pz, zi) => {
  const zone: Zone = { id: `z${zi + 1}`, n: zi + 1, wardIds: [], ...(pz.name && { name: pz.name }) };
  zones.push(zone);
  for (const pw of pz.wards) {
    const ward: Ward = {
      id: `w${pad(pw.no, 2)}`,
      n: pw.no,
      zoneId: zone.id,
      beatIds: [],
      grid: cells[cellIdx++],
      score: 0,
      rank: 0,
      ...(pw.name && { name: pw.name }),
    };
    wards.push(ward);
    zone.wardIds.push(ward.id);
    health.set(ward.id, isRedWard(cellIdx) ? rng.between(0.04, 0.2) : rng.between(0.5, 0.97));
  }
});
const wardById = new Map(wards.map((w) => [w.id, w]));

// ---------- People ----------

const workers: Worker[] = [];
const roleCounters: Record<string, number> = {};
const addWorker = (role: Worker['role'], zoneId: string | null, wardId: string | null, crewOf: string | null) => {
  roleCounters[role] = (roleCounters[role] ?? 0) + 1;
  const n = roleCounters[role];
  const w: Worker = { id: `${role.slice(0, 3)}-${pad(n, 4)}`, role, n, zoneId, wardId, crewOf };
  workers.push(w);
  return w;
};

// ULB officers (city level) and one IEC officer per zone.
const ulbOfficers = [addWorker('ulb_officer', null, null, null), addWorker('ulb_officer', null, null, null)];
const iecByZone = new Map(zones.map((z) => [z.id, addWorker('iec_officer', z.id, null, null)]));

// One SI per two wards (within a zone).
const siByWard = new Map<string, Worker>();
for (const zone of zones) {
  for (let i = 0; i < zone.wardIds.length; i += 2) {
    const si = addWorker('si', zone.id, zone.wardIds[i], null);
    siByWard.set(zone.wardIds[i], si);
    if (zone.wardIds[i + 1]) siByWard.set(zone.wardIds[i + 1], si);
  }
}

// Beats (3–6 per ward); one Daroga per two beats.
const beats: Beat[] = [];
let beatN = 0;
for (const ward of wards) {
  const nBeats = rng.int(3, 6);
  let daroga: Worker | null = null;
  for (let b = 0; b < nBeats; b++) {
    if (b % 2 === 0) daroga = addWorker('daroga', ward.zoneId, ward.id, null);
    beatN++;
    const beat: Beat = { id: `b${pad(beatN, 3)}`, n: beatN, wardId: ward.id, zoneId: ward.zoneId, darogaId: daroga!.id };
    beats.push(beat);
    ward.beatIds.push(beat.id);
  }
}
const beatById = new Map(beats.map((b) => [b.id, b]));

// Supervisors (2 per ward) and sanitation crews to reach ~1,800 workers.
const fixedCount = workers.length + wards.length * 2;
const crewTotal = TARGET_WORKERS - fixedCount;
const wardWeights = wards.map(() => rng.between(0.8, 1.2));
const weightSum = wardWeights.reduce((a, b) => a + b, 0);
let crewAssigned = 0;
wards.forEach((ward, i) => {
  const sups = [addWorker('supervisor', ward.zoneId, ward.id, null), addWorker('supervisor', ward.zoneId, ward.id, null)];
  const size = i === wards.length - 1 ? crewTotal - crewAssigned : Math.round((crewTotal * wardWeights[i]) / weightSum);
  crewAssigned += size;
  for (let k = 0; k < size; k++) addWorker('sanitation_worker', ward.zoneId, ward.id, sups[k % 2].id);
});

// ---------- Assets ----------

const assets: Asset[] = [];
const moduleCounters: Record<ModuleId, number> = { sweeping: 0, litter_bins: 0, toilet: 0, nala: 0, ctu_gvp: 0 };
for (const ward of wards) {
  const n = Math.round(ASSETS_PER_WARD * rng.between(0.75, 1.25));
  for (const module of MODULE_IDS) {
    const count = Math.max(1, Math.round(n * MODULE_SHARE[module] * rng.between(0.8, 1.2)));
    for (let k = 0; k < count; k++) {
      moduleCounters[module]++;
      const beatId = rng.pick(ward.beatIds);
      const margin = 60;
      assets.push({
        id: `a${pad(assets.length + 1, 4)}`,
        code: `${MODULE_PREFIX[module]}-${pad(moduleCounters[module], 4)}`,
        module,
        beatId,
        wardId: ward.id,
        zoneId: ward.zoneId,
        pos: {
          x: Math.round(ward.grid.col * CELL + rng.between(margin, CELL - margin)),
          y: Math.round(ward.grid.row * CELL + rng.between(margin, CELL - margin)),
        },
      });
    }
  }
}
const assetById = new Map(assets.map((a) => [a.id, a]));

// Assets grouped by Daroga and module (targets are per Daroga per module).
const darogaModuleAssets = new Map<string, Asset[]>();
for (const a of assets) {
  const key = `${beatById.get(a.beatId)!.darogaId}|${a.module}`;
  if (!darogaModuleAssets.has(key)) darogaModuleAssets.set(key, []);
  darogaModuleAssets.get(key)!.push(a);
}

// ---------- Inspections, SI review, actions ----------

const inspections: Inspection[] = [];
const actions: Action[] = [];
const targetByWardModuleDay = new Map<string, number>(); // `${wardId}|${module}|${d}`

const phaseByKey = new Map<string, number>();
let inspN = 0;
let actionN = 0;

for (let d = WINDOW_DAYS; d >= 1; d--) {
  for (const [key, list] of darogaModuleAssets) {
    const [, module] = key.split('|') as [string, ModuleId];
    const wardId = list[0].wardId;
    const h = health.get(wardId)!;
    // 20% of assigned locations per day; fractions carry over so the long-run target is exactly 20%.
    const share = (city.rules.darogaDailyTargetPct / 100) * list.length;
    const phase = phaseByKey.get(key) ?? rng.next();
    phaseByKey.set(key, phase);
    const day = WINDOW_DAYS - d + 1;
    const target = Math.floor(share * day + phase) - Math.floor(share * (day - 1) + phase);
    const tk = `${wardId}|${module}|${d}`;
    targetByWardModuleDay.set(tk, (targetByWardModuleDay.get(tk) ?? 0) + target);

    // Achievement vs target: healthy wards ~85–95%, weak wards ~60–70%.
    const achieve = clamp(0.54 + 0.31 * h + rng.noise(0.08), 0.35, 1);
    const done = Math.min(list.length, Math.max(0, Math.round(target * achieve + rng.noise(0.5))));
    const chosen = rng.shuffle([...list]).slice(0, done);

    for (const asset of chosen) {
      inspN++;
      const submitT = abs({ d, m: Math.round(rng.between(6 * 60 + 30, 13 * 60 + 30)) });
      const id = `INS-${pad(inspN, 5)}`;
      rng.chance(0.025); // kept so the seeded sequence (and every other figure) stays stable
      // What the photos actually show (SI is the official source of truth).
      const pClean = 0.78 + 0.18 * h;
      const actuallyClean = rng.chance(pClean);

      // AI suggestion: separate from official status.
      let verdict: AiVerdict;
      let confidence: number | null;
      if (d === 1 && rng.chance(0.01)) {
        verdict = 'awaiting';
        confidence = null;
      } else if (rng.chance(0.07)) {
        verdict = 'unable_to_assess';
        confidence = Math.round(rng.between(0.3, 0.55) * 100) / 100;
      } else if (rng.chance(0.9)) {
        verdict = actuallyClean ? 'clean' : 'not_cleaned';
        confidence = Math.round(rng.between(0.74, 0.98) * 100) / 100;
      } else {
        verdict = actuallyClean ? 'not_cleaned' : 'clean';
        confidence = Math.round(rng.between(0.52, 0.72) * 100) / 100;
      }

      inspections.push({
        id,
        assetId: asset.id,
        module,
        beatId: asset.beatId,
        wardId,
        zoneId: asset.zoneId,
        darogaId: beatById.get(asset.beatId)!.darogaId,
        at: rel(submitT),
        pos: { x: asset.pos.x + rng.int(-12, 12), y: asset.pos.y + rng.int(-12, 12) },
        photoCount: rng.int(1, 4),
        status: 'pending_review',
        ai: { verdict, confidence },
        si: null,
        actionId: null,
      });
      (inspections[inspections.length - 1] as Inspection & { _clean?: boolean })._clean = actuallyClean;
    }
  }
}

// SI review: automatic 10% daily sample per SI (rounded up), plus extra reviews as time allows.
const siIds = [...new Set([...siByWard.values()].map((s) => s.id))];
for (let d = WINDOW_DAYS; d >= 1; d--) {
  for (const siId of siIds) {
    const pool = inspections.filter(
      (i) => i.at.d === d && i.status === 'pending_review' && siByWard.get(i.wardId)!.id === siId,
    );
    if (pool.length === 0) continue;
    const sampleSize = Math.ceil((city.rules.siSamplePct / 100) * pool.length);
    const order = rng.shuffle([...pool]);
    order.forEach((insp, idx) => {
      const inSample = idx < sampleSize;
      const h = health.get(insp.wardId)!;
      const ageDays = d;
      const pReview = inSample
        ? ageDays >= 2 ? 0.98 : 0.7
        : clamp((0.12 + 0.16 * (ageDays - 1)) * (0.75 + 0.4 * h), 0, 0.85);
      if (!rng.chance(pReview)) return;
      const reviewT = workHours(abs(insp.at) + rng.between(90, 60 * 30));
      if (reviewT > NOW) return;
      const clean = (insp as Inspection & { _clean?: boolean })._clean!;
      insp.si = { siId, inSample, result: clean ? 'cleaned' : 'not_cleaned', at: rel(reviewT) };
      insp.status = clean ? 'cleaned' : 'not_cleaned';
    });
  }
}

// ULB officer marks Action required on rejected reports → IEC officer → corrective evidence → verified.
for (const insp of inspections) {
  if (insp.status !== 'not_cleaned' || !insp.si) continue;
  const siT = abs(insp.si.at);
  const raiseT = workHours(siT + rng.between(120, 60 * 40));
  if (raiseT > NOW || !rng.chance(0.82)) continue; // the rest still wait for the ULB officer

  actionN++;
  const ulb = rng.pick(ulbOfficers);
  const iec = iecByZone.get(insp.zoneId)!;
  const events: ActionEvent[] = [{ type: 'raised', at: rel(raiseT), byId: ulb.id }];
  const h = health.get(insp.wardId)!;
  const slow = rng.chance(0.1 + 0.25 * (1 - h));
  const uploadT = workHours(raiseT + (slow ? rng.between(60 * 70, 60 * 140) : rng.between(60 * 3, 60 * 30)));
  let stage: Action['stage'] = 'action_required';

  if (uploadT <= NOW) {
    events.push({ type: 'evidence_uploaded', at: rel(uploadT), byId: iec.id });
    stage = 'evidence_submitted';
    const verifyT = workHours(uploadT + rng.between(60, 60 * 20));
    if (verifyT <= NOW) {
      events.push({ type: 'verified', at: rel(verifyT), byId: ulb.id });
      stage = 'action_taken';
    }
  } else if (NOW - raiseT > city.rules.escalateAfterDays * 1440) {
    events.push({ type: 'escalated', at: rel(raiseT + city.rules.escalateAfterDays * 1440), byId: ulb.id });
    stage = 'escalated';
  }

  const action: Action = {
    id: `ACT-${pad(actionN, 4)}`,
    inspectionId: insp.id,
    wardId: insp.wardId,
    zoneId: insp.zoneId,
    module: insp.module,
    stage,
    raisedBy: ulb.id,
    iecOfficerId: iec.id,
    events,
  };
  actions.push(action);
  insp.actionId = action.id;
  insp.status =
    stage === 'action_taken' ? 'action_taken' : stage === 'escalated' ? 'escalated' : 'action_required';
}
for (const i of inspections) delete (i as Inspection & { _clean?: boolean })._clean;

// ---------- Attendance ----------

const wardAttendanceRate = new Map(
  wards.map((w) => [w.id, clamp(0.853 + 0.085 * health.get(w.id)! + rng.noise(0.006), 0.851, 0.939)]),
);
// Pick exactly round(total × rate) present workers per ward so ward figures stay in the 85–94% band.
const presentSet = new Set<string>();
for (const ward of wards) {
  const list = rng.shuffle(workers.filter((w) => w.wardId === ward.id));
  // Cap at 94%: rounding on small wards could land at 94.7% (the cap never binds for the demo city).
  const n = Math.min(Math.round(list.length * wardAttendanceRate.get(ward.id)!), Math.floor(list.length * 0.94));
  list.slice(0, n).forEach((w) => presentSet.add(w.id));
}
/** Punch time peaks around 06:10 (triangular 05:30–07:30). Same single RNG draw as before. */
const punchMinute = (u: number): number => {
  const lo = 5 * 60 + 30, mode = 6 * 60 + 10, hi = 7 * 60 + 30;
  const f = (mode - lo) / (hi - lo);
  return Math.round(u < f ? lo + Math.sqrt(u * (hi - lo) * (mode - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - mode)));
};
const attendanceToday: AttendanceRecord[] = workers.map((w) => {
  const present = w.wardId ? presentSet.has(w.id) : rng.chance(0.95);
  if (!present) return { workerId: w.id, status: 'absent', punch: null };
  const crew = w.role === 'sanitation_worker' && rng.chance(0.4);
  return {
    workerId: w.id,
    status: 'present',
    punch: {
      m: punchMinute(rng.next()),
      method: crew ? 'face_crew' : 'face_self',
      markedBy: crew ? w.crewOf : null,
      insideGeofence: rng.chance(0.985),
    },
  };
});

const attByWard: WardAttendance[] = wards.map((w) => ({ wardId: w.id, zoneId: w.zoneId, total: 0, present: 0 }));
const attIdx = new Map(attByWard.map((a) => [a.wardId, a]));
const attCity = { total: 0, present: 0 };
attendanceToday.forEach((rec, i) => {
  const w = workers[i];
  const bucket = w.wardId ? attIdx.get(w.wardId)! : attCity;
  bucket.total++;
  if (rec.status === 'present') bucket.present++;
});

// ---------- Summary per ward × module ----------

const zeroStatus = (): StatusCounts => ({
  pending_review: 0, cleaned: 0, not_cleaned: 0, action_required: 0, action_taken: 0, escalated: 0,
});
const zeroAi = (): AiCounts => ({ clean: 0, not_cleaned: 0, unable_to_assess: 0, awaiting: 0 });

const wardModules: WardModuleSummary[] = [];
const wmIdx = new Map<string, WardModuleSummary>();
for (const ward of wards) {
  for (const module of MODULE_IDS) {
    let target = 0;
    for (let d = 1; d <= WINDOW_DAYS; d++) target += targetByWardModuleDay.get(`${ward.id}|${module}|${d}`) ?? 0;
    const row: WardModuleSummary = {
      wardId: ward.id,
      zoneId: ward.zoneId,
      module,
      assets: assets.filter((a) => a.wardId === ward.id && a.module === module).length,
      target,
      received: 0,
      uniqueInspected: 0,
      status: zeroStatus(),
      aiPending: zeroAi(),
      siSampleTarget: 0,
      siReviewed: 0,
      actionsRaised: 0,
      actionsTaken: 0,
    };
    wardModules.push(row);
    wmIdx.set(`${ward.id}|${module}`, row);
  }
}

const uniq = new Map<string, Set<string>>();
// SI sample target per ward × module: share of each SI's daily rounded-up sample.
for (const insp of inspections) {
  const row = wmIdx.get(`${insp.wardId}|${insp.module}`)!;
  row.received++;
  row.status[insp.status]++;
  if (insp.status === 'pending_review') row.aiPending[insp.ai.verdict]++;
  if (insp.si) row.siReviewed++;
  const k = `${insp.wardId}|${insp.module}`;
  if (!uniq.has(k)) uniq.set(k, new Set());
  uniq.get(k)!.add(insp.assetId);
}
// Sample target = 10% of received, rounded up (per ward × module approximation of the daily rule).
for (const row of wardModules) {
  row.siSampleTarget = Math.ceil((city.rules.siSamplePct / 100) * row.received);
  row.uniqueInspected = uniq.get(`${row.wardId}|${row.module}`)?.size ?? 0;
}
for (const a of actions) {
  const row = wmIdx.get(`${a.wardId}|${a.module}`)!;
  row.actionsRaised++;
  if (a.stage === 'action_taken') row.actionsTaken++;
}

// ---------- Ward score and ranking ----------
// Score out of 100 = coverage 30 + cleaned share of reviewed 30 + target achievement 15
//                    + action closure 10 + attendance 15.
for (const ward of wards) {
  const rows = wardModules.filter((r) => r.wardId === ward.id);
  const sum = (f: (r: WardModuleSummary) => number) => rows.reduce((a, r) => a + f(r), 0);
  const coverage = sum((r) => r.uniqueInspected) / Math.max(1, sum((r) => r.assets));
  const reviewed = sum((r) => r.siReviewed);
  const cleanShare = reviewed ? sum((r) => r.status.cleaned) / reviewed : 0.8;
  const achieve = Math.min(1, sum((r) => r.received) / Math.max(1, sum((r) => r.target)));
  const raised = sum((r) => r.actionsRaised);
  const closure = raised ? sum((r) => r.actionsTaken) / raised : 1;
  const att = attIdx.get(ward.id)!;
  const attPct = att.present / Math.max(1, att.total);
  // Each part is scaled from a realistic floor so the score spreads across 0–100.
  const part = (v: number, floor: number) => clamp((v - floor) / (1 - floor), 0, 1);
  const score =
    30 * part(coverage, 0.35) +
    30 * part(cleanShare, 0.6) +
    15 * part(achieve, 0.4) +
    10 * closure +
    15 * part(attPct, 0.7);
  ward.score = Math.round(score * 10) / 10;
}
[...wards].sort((a, b) => b.score - a.score).forEach((w, i) => (w.rank = i + 1));

// ---------- Daily totals (window) ----------

const daily: DailyTotal[] = [];
for (let d = 1; d <= WINDOW_DAYS; d++) {
  let target = 0;
  for (const ward of wards) for (const m of MODULE_IDS) target += targetByWardModuleDay.get(`${ward.id}|${m}|${d}`) ?? 0;
  const day = inspections.filter((i) => i.at.d === d);
  daily.push({
    d,
    target,
    received: day.length,
    siReviewed: day.filter((i) => i.si).length,
    cleaned: day.filter((i) => i.status === 'cleaned').length,
  });
}

// ---------- 90-day ward history ----------
// Days 1..7 come from the real records above; older days are synthesised around the same levels.

const history: WardHistory[] = wards.map((ward) => {
  const h = health.get(ward.id)!;
  const dayTarget = MODULE_IDS.reduce((a, m) => a + (targetByWardModuleDay.get(`${ward.id}|${m}|1`) ?? 0), 0);
  const att = attIdx.get(ward.id)!;
  const target: number[] = [];
  const received: number[] = [];
  const attendancePct: number[] = [];
  for (let d = 0; d < HISTORY_DAYS; d++) {
    if (d === 0) {
      target.push(dayTarget);
      received.push(0); // today's inspections are still in progress
      attendancePct.push(Math.round((att.present / att.total) * 1000) / 10);
      continue;
    }
    target.push(dayTarget);
    if (d <= WINDOW_DAYS) {
      received.push(inspections.filter((i) => i.wardId === ward.id && i.at.d === d).length);
    } else {
      // Slight improvement trend over the last 90 days.
      const trend = (d / HISTORY_DAYS) * 0.08;
      received.push(Math.max(0, Math.round(dayTarget * clamp(0.58 + 0.36 * h - trend + rng.noise(0.1), 0.3, 1))));
    }
    attendancePct.push(
      Math.round(clamp((0.85 + 0.09 * h - (d / HISTORY_DAYS) * 0.02 + rng.noise(0.025)) * 100, 78, 98) * 10) / 10,
    );
  }
  return { wardId: ward.id, target, received, attendancePct };
});

// ---------- Plants ----------

const plantSpecs: {
  kind: Plant['kind'];
  base: number;
  capacity: number;
  recovery: number;
  reject: number;
  reportRate: number;
  zone: number;
  materials: Plant['materials'];
}[] = [
  {
    kind: 'mrf', base: 118, capacity: 150, recovery: 0.22, reject: 0.52, reportRate: 0.97, zone: 2,
    materials: [
      { key: 'plastic', share: 0.38 }, { key: 'paper', share: 0.22 }, { key: 'cardboard', share: 0.2 },
      { key: 'metal', share: 0.12 }, { key: 'glass', share: 0.08 },
    ],
  },
  { kind: 'compost', base: 86, capacity: 100, recovery: 0.27, reject: 0.14, reportRate: 0.96, zone: 4, materials: [{ key: 'compost', share: 1 }] },
  { kind: 'rdf', base: 64, capacity: 90, recovery: 0.33, reject: 0.24, reportRate: 0.86, zone: 6, materials: [{ key: 'rdf', share: 1 }] },
];
const plants: Plant[] = plantSpecs.map((spec, i) => {
  // Same 3 plants everywhere; tonnage scales with the city's ward count (demo: x1).
  spec.base *= SCALE;
  spec.capacity = Math.round(spec.capacity * SCALE);
  const zone = zones[Math.round((spec.zone * zones.length) / 6) - 1];
  const anchorWard = wardById.get(zone.wardIds[0])!;
  const days = [];
  for (let d = 1; d <= HISTORY_DAYS; d++) {
    const reported = rng.chance(spec.reportRate);
    const received = Math.round(spec.base * (1 + rng.noise(0.12)) * 10) / 10;
    const recovered = Math.round(received * clamp(spec.recovery + rng.noise(0.04), 0.1, 0.45) * 10) / 10;
    const reject = Math.round(received * clamp(spec.reject + rng.noise(0.03), 0.02, 0.65) * 10) / 10;
    days.push({
      d,
      reported,
      receivedMt: reported ? received : 0,
      recoveredMt: reported ? recovered : 0,
      rejectMt: reported ? reject : 0,
    });
  }
  return {
    id: `p${i + 1}`,
    n: i + 1,
    kind: spec.kind,
    zoneId: zone.id,
    pos: { x: anchorWard.grid.col * CELL + 500, y: anchorWard.grid.row * CELL + 500 },
    capacityMt: spec.capacity,
    materials: spec.materials,
    days,
  };
});
// Plants reporting = reported yesterday; tonnage = window totals.
const plantSummary = {
  total: plants.length,
  reporting: plants.filter((p) => p.days.find((x) => x.d === 1)!.reported).length,
  receivedMt: 0,
  recoveredMt: 0,
};
for (const p of plants) {
  for (const day of p.days) {
    if (day.d > WINDOW_DAYS) continue;
    plantSummary.receivedMt += day.receivedMt;
    plantSummary.recoveredMt += day.recoveredMt;
  }
}
plantSummary.receivedMt = Math.round(plantSummary.receivedMt * 10) / 10;
plantSummary.recoveredMt = Math.round(plantSummary.recoveredMt * 10) / 10;

// ---------- Recent evidence ----------

const recentEvidence: EvidenceCard[] = inspections
  .slice()
  .sort((a, b) => abs(b.at) - abs(a.at))
  .slice(0, 8)
  .map((i) => ({
    inspectionId: i.id,
    module: i.module,
    beatN: beatById.get(i.beatId)!.n,
    wardN: wardById.get(i.wardId)!.n,
    status: i.status,
    ai: i.ai.verdict,
    photoCount: i.photoCount,
    at: i.at,
  }));

// ---------- Guided tour case ----------
const tourAction = actions
  .filter((a) => a.stage === 'action_taken')
  .map((a) => ({ a, insp: inspections.find((i) => i.id === a.inspectionId)! }))
  .find(({ insp }) => insp.si?.inSample && insp.ai.verdict === 'not_cleaned' && (insp.ai.confidence ?? 0) >= 0.8 && insp.photoCount >= 2);
if (!tourAction) throw new Error('No suitable tour case');

// ---------- Write files ----------

const summary: SummaryFile = {
  wardModules: wardModules.map(encodeWardModule),
  attendance: attByWard,
  attendanceCityLevel: attCity,
  daily,
  plants: plantSummary,
  recentEvidence,
  tourInspectionId: tourAction.insp.id,
  people: {
    darogas: workers.filter((w) => w.role === 'daroga').length,
    sis: siIds.length,
    iecOfficers: iecByZone.size,
    workers: workers.length,
  },
};

mkdirSync(OUT, { recursive: true });
const write = (name: string, data: unknown) => {
  const json = JSON.stringify(data);
  writeFileSync(join(OUT, name), json + '\n');
  return { name, kb: Math.round(json.length / 102.4) / 10 };
};

const files = [
  write('city.json', { city, zones, wards, beats }),
  write('summary.json', summary),
  write('assets.json', assets.map(encodeAsset)),
  write('inspections.json', inspections.map((i) => encodeInspection(i, assetById.get(i.assetId)!))),
  write('actions.json', actions),
  write('workers.json', workers.map(encodeWorker)),
  write('attendance-today.json', attendanceToday.map(encodeAttendance)),
  write('history.json', history),
  write('plants.json', plants),
];

// ---------- Report ----------

const total = <K extends keyof WardModuleSummary>(k: K) =>
  wardModules.reduce((a, r) => a + (r[k] as number), 0);
const statusTotals = wardModules.reduce((acc, r) => {
  for (const [k, v] of Object.entries(r.status)) acc[k as ReportStatus] = (acc[k as ReportStatus] ?? 0) + v;
  return acc;
}, {} as Partial<Record<ReportStatus, number>>);
const aiTotals = wardModules.reduce((acc, r) => {
  for (const v of AI_VERDICTS) acc[v] = (acc[v] ?? 0) + r.aiPending[v];
  return acc;
}, {} as Partial<AiCounts>);
const wardCov = wards.map((w) => {
  const rows = wardModules.filter((r) => r.wardId === w.id);
  return rows.reduce((a, r) => a + r.uniqueInspected, 0) / rows.reduce((a, r) => a + r.assets, 0);
});
const wardAtt = attByWard.map((a) => a.present / a.total);
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const scores = wards.map((w) => w.score).sort((a, b) => a - b);

console.log(`${cityId} data generated`);
console.log(`  zones ${zones.length}, wards ${wards.length}, beats ${beats.length}, assets ${assets.length}, workers ${workers.length}`);
console.log(`  target ${total('target')}, received ${total('received')} (${pct(total('received') / total('target'))})`);
console.log(`  coverage ${pct(total('uniqueInspected') / total('assets'))} (ward range ${pct(Math.min(...wardCov))}–${pct(Math.max(...wardCov))})`);
console.log(`  attendance ward range ${pct(Math.min(...wardAtt))}–${pct(Math.max(...wardAtt))}`);
console.log('  status', statusTotals);
console.log('  AI on pending', aiTotals);
console.log(`  SI reviewed ${total('siReviewed')}, sample target ${total('siSampleTarget')}`);
console.log(`  actions ${actions.length}:`, actions.reduce((a, x) => ((a[x.stage] = (a[x.stage] ?? 0) + 1), a), {} as Record<string, number>));
console.log(`  ward scores min ${scores[0]}, median ${scores[scores.length >> 1]}, max ${scores[scores.length - 1]}; below 50: ${scores.filter((s) => s < 50).length}`);
console.log(`  plants reporting ${plantSummary.reporting}/${plantSummary.total}, received ${plantSummary.receivedMt} MT, recovered ${plantSummary.recoveredMt} MT`);
console.log('  files', files.map((f) => `${f.name} ${f.kb} KB`).join(', '));
