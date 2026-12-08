// Domain types for Matrix Track 2.0 demo data.
// Shared by scripts/generate-demo-data.ts and the app.
//
// Time model: demo data is stored relative to "today" so the demo never looks stale.
// A DemoTime is { d: days ago (0 = today), m: minutes after midnight IST }.

export const MODULE_IDS = ['sweeping', 'litter_bins', 'toilet', 'nala', 'ctu_gvp'] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

export const REPORT_STATUSES = [
  'pending_review',
  'cleaned',
  'not_cleaned',
  'action_required',
  'action_taken',
  'escalated',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
/** Every report status counts as a received (submitted) report. */
export type SubmittedStatus = ReportStatus;

export const AI_VERDICTS = ['clean', 'not_cleaned', 'unable_to_assess', 'awaiting'] as const;
export type AiVerdict = (typeof AI_VERDICTS)[number];

export type Rag = 'green' | 'amber' | 'red';

export interface DemoTime {
  /** Days before today (0 = today). */
  d: number;
  /** Minutes after midnight, IST. */
  m: number;
}

/** Position inside the demo city, in metres from the city's south-west corner. */
export interface Pos {
  x: number;
  y: number;
}

// ---------- Places ----------

export interface CityRules {
  /** Daroga daily inspection target, % of assigned locations per module. */
  darogaDailyTargetPct: number;
  /** SI automatic daily review sample, % of submitted reports. */
  siSamplePct: number;
  /** Open actions older than this many days become Escalated. */
  escalateAfterDays: number;
}

export interface City {
  id: string;
  /** Inspection window: the last N complete days (d = 1..N). */
  windowDays: number;
  historyDays: number;
  rules: CityRules;
  /** City size in metres (ward grid is laid out inside this box). */
  size: { w: number; h: number };
  wardCell: number;
}

export interface Zone {
  id: string;
  n: number;
  wardIds: string[];
  /** Real zone name (Patna circles); otherwise the zone shows "Zone N". */
  name?: { en: string; hi: string };
}

export interface Ward {
  id: string;
  n: number;
  zoneId: string;
  beatIds: string[];
  /** Cell in the city ward grid (used by the map and the offline SVG fallback). */
  grid: { col: number; row: number };
  /** Ward score out of 100 for the inspection window. */
  score: number;
  /** 1 = best. */
  rank: number;
  /** Ward name from public records (picker cities); otherwise the ward shows "Ward N". `n` is the real ward number. */
  name?: string;
}

export interface Beat {
  id: string;
  n: number;
  wardId: string;
  zoneId: string;
  darogaId: string;
}

export interface Asset {
  id: string;
  /** Display code, e.g. "BIN-0087". */
  code: string;
  module: ModuleId;
  beatId: string;
  wardId: string;
  zoneId: string;
  pos: Pos;
}

// ---------- People ----------

export const WORKER_ROLES = [
  'daroga',
  'si',
  'ulb_officer',
  'iec_officer',
  'supervisor',
  'sanitation_worker',
] as const;
export type WorkerRole = (typeof WORKER_ROLES)[number];

export interface Worker {
  id: string;
  /** Role label + number, e.g. "Daroga 12". Never a personal name. */
  role: WorkerRole;
  n: number;
  zoneId: string | null;
  wardId: string | null;
  /** Supervisor id for sanitation workers in a crew. */
  crewOf: string | null;
}

export type PunchMethod = 'face_self' | 'face_crew';

export interface AttendanceRecord {
  workerId: string;
  /** Today only (d = 0). */
  status: 'present' | 'absent';
  punch: {
    m: number;
    method: PunchMethod;
    /** Supervisor id when the crew was marked from one phone. */
    markedBy: string | null;
    insideGeofence: boolean;
  } | null;
}

// ---------- Work ----------

export interface AiSuggestion {
  verdict: AiVerdict;
  /** 0..1, absent while awaiting analysis. */
  confidence: number | null;
}

export interface SiReview {
  siId: string;
  inSample: boolean;
  result: 'cleaned' | 'not_cleaned';
  at: DemoTime;
}

export interface Inspection {
  id: string;
  assetId: string;
  module: ModuleId;
  beatId: string;
  wardId: string;
  zoneId: string;
  darogaId: string;
  at: DemoTime;
  pos: Pos;
  photoCount: number;
  /** Official status. AI never changes this. */
  status: ReportStatus;
  ai: AiSuggestion;
  si: SiReview | null;
  actionId: string | null;
}

export type ActionStage = 'action_required' | 'evidence_submitted' | 'action_taken' | 'escalated';

export interface ActionEvent {
  type: 'raised' | 'evidence_uploaded' | 'verified' | 'escalated';
  at: DemoTime;
  byId: string;
}

export interface Action {
  id: string;
  inspectionId: string;
  wardId: string;
  zoneId: string;
  module: ModuleId;
  stage: ActionStage;
  raisedBy: string;
  iecOfficerId: string;
  events: ActionEvent[];
}

export interface PlantDay {
  /** Days ago. */
  d: number;
  /** False = no submission that day (a reporting gap, not zero waste). */
  reported: boolean;
  receivedMt: number;
  recoveredMt: number;
  /** Reject / residual sent onward (e.g. to landfill). */
  rejectMt: number;
}

export type PlantKind = 'mrf' | 'compost' | 'rdf';
export type MaterialKey = 'plastic' | 'paper' | 'cardboard' | 'metal' | 'glass' | 'compost' | 'rdf';

export interface Plant {
  id: string;
  n: number;
  kind: PlantKind;
  zoneId: string;
  pos: Pos;
  /** Installed capacity, MT per day. */
  capacityMt: number;
  /** Share of recovered material by type (sums to 1). */
  materials: { key: MaterialKey; share: number }[];
  days: PlantDay[];
}

// ---------- Summary (small, loaded eagerly) ----------

export type StatusCounts = Record<SubmittedStatus, number>;
export type AiCounts = Record<AiVerdict, number>;

/** Totals for one ward and one module over the inspection window. */
export interface WardModuleSummary {
  wardId: string;
  zoneId: string;
  module: ModuleId;
  assets: number;
  target: number;
  received: number;
  uniqueInspected: number;
  status: StatusCounts;
  /** AI suggestions on reports still pending SI review. */
  aiPending: AiCounts;
  siSampleTarget: number;
  siReviewed: number;
  actionsRaised: number;
  actionsTaken: number;
}

export interface WardAttendance {
  wardId: string;
  zoneId: string;
  total: number;
  present: number;
}

export interface DailyTotal {
  d: number;
  target: number;
  received: number;
  /** Reports submitted that day that an SI has reviewed. */
  siReviewed: number;
  /** Of those, found Cleaned by the SI. */
  cleaned: number;
}

export interface EvidenceCard {
  inspectionId: string;
  module: ModuleId;
  beatN: number;
  wardN: number;
  status: ReportStatus;
  ai: AiVerdict;
  photoCount: number;
  at: DemoTime;
}

export interface Summary {
  wardModules: WardModuleSummary[];
  attendance: WardAttendance[];
  /** Workers not tied to a ward (ULB officers). */
  attendanceCityLevel: { total: number; present: number };
  daily: DailyTotal[];
  plants: { total: number; reporting: number; receivedMt: number; recoveredMt: number };
  recentEvidence: EvidenceCard[];
  /** A complete Action taken case used by the guided tour. */
  tourInspectionId: string;
  people: { darogas: number; sis: number; iecOfficers: number; workers: number };
}

/** summary.json on disk: same as Summary but ward × module rows are compact tuples. */
export type SummaryFile = Omit<Summary, 'wardModules'> & { wardModules: WardModuleRow[] };

// [wardId, moduleIdx, assets, target, received, uniqueInspected,
//  ...6 status counts (REPORT_STATUSES order), ...4 AI counts (AI_VERDICTS order),
//  siSampleTarget, siReviewed, actionsRaised, actionsTaken]
export type WardModuleRow = (string | number)[];

/** 90-day trend per ward: arrays indexed by days ago (index 0 = today). */
export interface WardHistory {
  wardId: string;
  target: number[];
  received: number[];
  attendancePct: number[];
}
