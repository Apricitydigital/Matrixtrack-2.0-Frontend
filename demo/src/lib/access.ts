// Who may fetch which demo data, and open which page. Pure data and functions only:
// app/api/demo/data enforces it on the server, the frontend imports it to hide the same things.

/** Login roles. The single source for the role list; the backend returns these exact strings. */
export const ROLES = ['admin', 'commissioner', 'ulb', 'viewer'] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (r: unknown): r is Role => (ROLES as readonly unknown[]).includes(r);

/** City data folders under api-data/ ("demo" is Demo Nagar Nigam). */
export const CITY_IDS = ['demo', 'indore', 'ujjain', 'bhopal', 'patna', 'gurugram'] as const;
export type CityId = (typeof CITY_IDS)[number];

/** Data files under api-data/<city>/ (without .json). */
export const DATA_FILES = ['city', 'summary', 'assets', 'inspections', 'actions', 'workers', 'attendance-today', 'history', 'plants'] as const;
export type DataFile = (typeof DATA_FILES)[number];

export const isCityId = (v: unknown): v is CityId => (CITY_IDS as readonly unknown[]).includes(v);
export const isDataFile = (v: unknown): v is DataFile => (DATA_FILES as readonly unknown[]).includes(v);

/** Files each role may fetch. Viewer gets no actions, workers, attendance rows, history or plants. */
export const ROLE_FILES: Record<Role, readonly DataFile[]> = {
  admin: DATA_FILES,
  commissioner: DATA_FILES,
  ulb: DATA_FILES,
  viewer: ['city', 'summary', 'assets', 'inspections'],
};

const DRILL = /^\/commissioner(\/(zone|ward|inspection)\/[^/]+)?$/;
/** Pages each role may open (path without query). /book, / and /login are public and not listed. */
const ROLE_PAGES: Record<Role, RegExp[]> = {
  admin: [/^/],
  commissioner: [/^\/home$/, DRILL, /^\/(records|attendance|plants)$/],
  ulb: [/^\/home$/, DRILL, /^\/(ulb|records|attendance|plants)$/],
  // Viewer also opens the sample ward page (see canOpen).
  viewer: [/^\/home$/, /^\/commissioner$/],
};

/** The one ward a viewer may open: the first ward of the city. */
export const sampleWardId = (wards: readonly { id: string }[]): string => wards[0]?.id ?? '';

export function canOpen(role: Role, path: string, sampleWard: string): boolean {
  const p = path.replace(/\/+$/, '') || '/';
  if (p === '/book') return true;
  return ROLE_PAGES[role].some((r) => r.test(p)) || (role === 'viewer' && p === `/commissioner/ward/${sampleWard}`);
}

/** Where to go after login: ?next= only when it is a path on this site ("/x", not "//host" or "/\host"). */
export const safeNext = (v: string | null): string => (v && /^\/(?![/\\])/.test(v) ? v : '/home');

/**
 * Which login an ID belongs to, checked before any password: the part before the last "@" (or the whole ID)
 * starts with "demo" not followed by a letter, or ends with "demo" not preceded by one. The domain is ignored.
 * demo.user@x.com, user.demo@x.com, demo1@x.com: demo. a@demo.in, notademo@x.com, demonstrator: real.
 * Routing only, not security: demo accounts exist only in USERS, real accounts only in the real backend.
 */
export const isDemoId = (id: string) => /^demo(?![a-z])|(?<![a-z])demo$/.test(id.trim().toLowerCase().replace(/@[^@]*$/, ''));

/** Viewer is read-only and sees only the headline sections. */
export const isViewer = (role: Role | undefined) => role === 'viewer';
/** ULB actions (Update target, Mark action required) belong to the ULB officer (and admin). */
export const canAct = (role: Role | undefined) => role === 'admin' || role === 'ulb';

type Row = (string | number)[];
type CityFile = { wards: { id: string }[]; beats: { id: string; wardId: string; darogaId?: string }[] };

/**
 * Removes what the role may not see, before the file is sent. Rows are the codec tuples (src/data/codec.ts):
 * asset [id, code, module, beatId, ...], inspection [id, assetId, ..., siId at 8, ...].
 * Viewer: beats, assets and inspections of the sample ward only, no person ids or headcounts, no other wards' attendance, no evidence list, no plant totals.
 */
export function trimForRole(role: Role, file: DataFile, data: unknown, city: CityFile | null, assets?: Row[]): unknown {
  if (role !== 'viewer') return data;
  if (!city) return null;
  const ward = sampleWardId(city.wards);
  const beats = new Set(city.beats.filter((b) => b.wardId === ward).map((b) => b.id));
  switch (file) {
    case 'city':
      return { ...(data as CityFile), beats: city.beats.filter((b) => beats.has(b.id)).map((b) => ({ ...b, darogaId: '' })) };
    case 'summary': {
      // Per-ward attendance only for the sample ward; the other wards fold into the city-level row, so the city total stays right.
      const s = data as { attendance: { wardId: string; total: number; present: number }[]; attendanceCityLevel: { total: number; present: number } };
      const rest = s.attendance.filter((a) => a.wardId !== ward);
      const cityLevel = rest.reduce((c, a) => ({ total: c.total + a.total, present: c.present + a.present }), s.attendanceCityLevel);
      return {
        ...s,
        attendance: s.attendance.filter((a) => a.wardId === ward),
        attendanceCityLevel: cityLevel,
        people: { darogas: 0, sis: 0, iecOfficers: 0, workers: 0 },
        recentEvidence: [],
        tourInspectionId: '',
        plants: { total: 0, reporting: 0, receivedMt: 0, recoveredMt: 0 },
      };
    }
    case 'assets':
      return (data as Row[]).filter((r) => beats.has(r[3] as string));
    case 'inspections': {
      const ids = new Set((assets ?? []).filter((r) => beats.has(r[3] as string)).map((r) => r[0]));
      // Keep "SI reviewed" (non-empty) without saying which SI.
      return (data as Row[]).filter((r) => ids.has(r[1])).map((r) => r.map((v, i) => (i === 8 && v ? 'si' : v)));
    }
    default:
      return null; // not in ROLE_FILES.viewer; api/data.ts answers 403 before this
  }
}
