// Typed access to the demo data, fetched from /api/data (logged-in users only; the server trims it per role).
// The app routes' login gate (src/features/auth/RequireLogin.tsx) awaits loadCity() before any page that reads
// the exports below renders. Public pages (/, /login, /book) never touch them.
// Only the chosen city's files load; everything past city.json and summary.json loads on demand.

import {
  decodeAsset,
  decodeAttendance,
  decodeInspection,
  decodeWardModule,
  decodeWorker,
  type AssetRow,
  type AttendanceRow,
  type InspectionRow,
  type WorkerRow,
} from './codec';
import type {
  Action,
  Asset,
  Beat,
  City,
  Inspection,
  Plant,
  Summary,
  SummaryFile,
  Ward,
  WardHistory,
  Zone,
} from '../types';

let dir = 'demo';
async function json<T>(name: string): Promise<T> {
  const r = await fetch(`/api/demo/data?city=${dir}&file=${name}`, { credentials: 'same-origin' });
  if (r.status === 401) {
    // Session ended: a full reload to the login page also drops the data already in memory.
    location.assign(`${import.meta.env.BASE_URL}login?ended=1&next=${encodeURIComponent(location.pathname.slice(import.meta.env.BASE_URL.length - 1) + location.search)}`);
    return new Promise<T>(() => {});
  }
  if (!r.ok) throw new Error(`Demo data ${name}: ${r.status}`);
  return (await r.json()) as T;
}

export let city: City;
export let zones: Zone[];
export let wards: Ward[];
export let beats: Beat[];
export let zoneById: Map<string, Zone>;
export let wardById: Map<string, Ward>;
export let beatById: Map<string, Beat>;
export let summary: Summary;

export async function loadCity(id: string) {
  dir = id;
  const [raw, sf] = await Promise.all([
    json<{ city: City; zones: Zone[]; wards: Ward[]; beats: Beat[] }>('city'),
    json<SummaryFile>('summary'),
  ]);
  ({ city, zones, wards, beats } = raw);
  zoneById = new Map(zones.map((z) => [z.id, z]));
  wardById = new Map(wards.map((w) => [w.id, w]));
  beatById = new Map(beats.map((b) => [b.id, b]));
  const wardZone = new Map(wards.map((w) => [w.id, w.zoneId]));
  summary = { ...sf, wardModules: sf.wardModules.map((r) => decodeWardModule(r, wardZone)) };
}

// ---------- Lazy loaders (cached) ----------

function once<T>(load: () => Promise<T>): () => Promise<T> {
  let p: Promise<T> | null = null;
  return () => (p ??= load());
}

export const loadAssets = once(async (): Promise<Map<string, Asset>> => {
  const rows = await json<AssetRow[]>('assets');
  return new Map(rows.map((r) => [r[0], decodeAsset(r, beatById)]));
});

export const loadInspections = once(async (): Promise<Inspection[]> => {
  const [assets, rows] = await Promise.all([loadAssets(), json<InspectionRow[]>('inspections')]);
  return rows.map((r) => decodeInspection(r, assets, beatById));
});

export const loadActions = once(() => json<Action[]>('actions'));
export const loadWorkers = once(async () => (await json<WorkerRow[]>('workers')).map(decodeWorker));
export const loadAttendanceToday = once(async () => (await json<AttendanceRow[]>('attendance-today')).map(decodeAttendance));
export const loadHistory = once(() => json<WardHistory[]>('history'));
export const loadPlants = once(() => json<Plant[]>('plants'));
