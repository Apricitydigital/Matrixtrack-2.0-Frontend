import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, MapPinOff, ScanFace, Users } from 'lucide-react';
import { wardById, wards, zones } from '../../data';
import { fmtClock, fmtInt } from '../../lib/format';
import { personLabel } from '../../lib/people';
import { Card } from '../../components/ui/Card';
import type { AttendanceRecord, Worker } from '../../types';
import { cityLabel, wardLabel, zoneLabel } from '../../lib/city';

export interface PunchRow {
  worker: Worker;
  rec: AttendanceRecord;
}

const PAGE = 5;
const selectCls = 'mt-1 w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-navy';

/** Filters live in the URL (?zone, ward, status, method, geofence) so headline numbers can link here. */
export function useRegisterFilter() {
  const [params, setParams] = useSearchParams();
  const f = {
    zone: params.get('zone') ?? '',
    ward: params.get('ward') ?? '',
    status: params.get('status') ?? '',
    method: params.get('method') ?? '',
    geofence: params.get('geofence') ?? '',
  };
  const set = (updates: Partial<typeof f>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return { f, set, clear: () => setParams({}, { replace: true, preventScrollReset: true }) };
}

export function PunchRegister({ rows }: { rows: PunchRow[] }) {
  const { t, i18n } = useTranslation();
  const { f, set, clear } = useRegisterFilter();
  const [shown, setShown] = useState(PAGE);

  const filtered = useMemo(
    () =>
      rows
        .filter(({ worker: w, rec: r }) => {
          if (f.zone && w.zoneId !== f.zone) return false;
          if (f.ward && w.wardId !== f.ward) return false;
          if (f.status && r.status !== f.status) return false;
          if (f.method && r.punch?.method !== f.method) return false;
          if (f.geofence === 'outside' && (!r.punch || r.punch.insideGeofence)) return false;
          if (f.geofence === 'inside' && (!r.punch || !r.punch.insideGeofence)) return false;
          return true;
        })
        // Outside-geofence first, then absent, then by punch time.
        .sort((a, b) => {
          const rank = (x: PunchRow) => (x.rec.punch && !x.rec.punch.insideGeofence ? 0 : x.rec.status === 'absent' ? 1 : 2);
          return rank(a) - rank(b) || (a.rec.punch?.m ?? 0) - (b.rec.punch?.m ?? 0);
        }),
    [rows, f.zone, f.ward, f.status, f.method, f.geofence],
  );

  const wardOptions = wards.filter((w) => !f.zone || w.zoneId === f.zone);
  const select = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <label className="block text-xs font-medium text-muted">
      {label}
      <select
        className={selectCls}
        value={value}
        onChange={(e) => {
          setShown(PAGE);
          onChange(e.target.value);
        }}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card icon={ScanFace} id="register" title={t('attendance.register.title')} description={t('attendance.register.body')}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {select(t('attendance.register.zone'), f.zone, (v) => set({ zone: v, ward: '' }), [
          ['', t('attendance.register.allZones')],
          ...zones.map((z) => [z.id, zoneLabel(z.n, t)] as [string, string]),
        ])}
        {select(t('attendance.register.ward'), f.ward, (v) => set({ ward: v }), [
          ['', t('attendance.register.allWards')],
          ...wardOptions.map((w) => [w.id, wardLabel(w.n, t)] as [string, string]),
        ])}
        {select(t('attendance.register.status'), f.status, (v) => set({ status: v }), [
          ['', t('attendance.register.all')],
          ['present', t('attendance.register.present')],
          ['absent', t('attendance.register.absent')],
        ])}
        {select(t('attendance.register.method'), f.method, (v) => set({ method: v }), [
          ['', t('attendance.register.all')],
          ['face_self', t('attendance.register.self')],
          ['face_crew', t('attendance.register.crew')],
        ])}
        {select(t('attendance.register.geofence'), f.geofence, (v) => set({ geofence: v }), [
          ['', t('attendance.register.all')],
          ['inside', t('attendance.register.inside')],
          ['outside', t('attendance.register.outside')],
        ])}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h3 className="text-base font-bold" aria-live="polite">
          {t('attendance.register.count', { n: fmtInt(filtered.length) })}
        </h3>
        <button type="button" onClick={clear} className="ml-auto rounded-md text-xs font-semibold text-teal-ink underline underline-offset-4">
          {t('attendance.register.clear')}
        </button>
      </div>

      {filtered.length === 0 && <p className="mt-3 rounded-lg bg-hero p-4 text-sm">{t('attendance.register.empty')}</p>}
      <ul className="mt-3 divide-y divide-line">
        {filtered.slice(0, shown).map(({ worker: w, rec: r }) => {
          const ward = w.wardId ? wardById.get(w.wardId) : undefined;
          const outside = r.punch && !r.punch.insideGeofence;
          return (
            <li key={w.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-2.5 md:grid-cols-[1.2fr_1fr_1.4fr_auto]">
              <div className="min-w-0">
                <p className="font-semibold text-navy">{personLabel(w.id, t)}</p>
                <p className="text-xs text-muted">
                  {w.zoneId ? zoneLabel(Number(w.zoneId.slice(1)), t) : cityLabel(t)}
                  {ward && <> · {wardLabel(ward.n, t)}</>}
                </p>
              </div>
              <p className="text-sm text-navy tabular md:order-none">{r.punch ? fmtClock(r.punch.m, i18n.language) : t('attendance.register.noPunch')}</p>
              <div className="col-span-2 flex flex-wrap gap-1.5 md:col-span-1">
                {r.punch && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-hero px-2 py-0.5 text-xs font-medium text-navy">
                    {r.punch.method === 'face_crew' ? <Users aria-hidden="true" className="size-3.5" /> : <ScanFace aria-hidden="true" className="size-3.5" />}
                    {r.punch.method === 'face_crew' && r.punch.markedBy
                      ? t('attendance.register.crewBy', { sup: personLabel(r.punch.markedBy, t) })
                      : t('attendance.register.self')}
                  </span>
                )}
                {r.punch && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      outside ? 'bg-rose-wash text-rose-ink' : 'bg-teal-wash text-teal-ink'
                    }`}
                  >
                    {outside ? <MapPinOff aria-hidden="true" className="size-3.5" /> : <MapPin aria-hidden="true" className="size-3.5" />}
                    {outside ? t('attendance.register.outside') : t('attendance.register.inside')}
                  </span>
                )}
              </div>
              <span
                className={`hidden justify-self-end rounded-full border px-2 py-0.5 text-xs font-semibold md:inline-block ${
                  r.status === 'present' ? 'border-good/40 text-teal-ink' : 'border-act/40 text-rose-ink'
                }`}
              >
                {t(`attendance.register.${r.status}`)}
              </span>
            </li>
          );
        })}
      </ul>
      {filtered.length > shown && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="rounded-full border border-navy px-4 py-2 text-sm font-semibold text-navy hover:bg-hero"
          >
            {t('attendance.register.showMore', { n: Math.min(PAGE, filtered.length - shown) })}
          </button>
          <span className="text-xs text-muted">
            {t('attendance.register.showing', { shown: fmtInt(shown), total: fmtInt(filtered.length) })}
          </span>
        </div>
      )}
    </Card>
  );
}
