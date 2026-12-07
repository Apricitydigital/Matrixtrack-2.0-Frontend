import { Skeleton } from '../components/ui/Skeleton';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPinOff, ScanFace, Table2, UserCheck, UserX, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { loadAttendanceToday, loadHistory, loadWorkers, summary, wardById, zones } from '../data';
import { fmtInt, fmtPct, pct } from '../lib/format';
import { ragForAttendance } from '../lib/rag';
import { useAsync } from '../lib/useAsync';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { RagBadge } from '../components/ui/RagBadge';
import { BarList } from '../components/ui/BarList';
import { MoreDetail } from '../components/ui/MoreDetail';
import { PeopleRow, Ring, UnitGrid } from '../components/ui/MiniViz';
import { ShowAll, TOP } from '../components/ui/ShowAll';

// Charts (and the chart library) load only when the officer opens the detail.
const CheckinChart = lazy(() => import('../features/attendance/AttendanceCharts').then((m) => ({ default: m.CheckinChart })));
const AttendanceTrend = lazy(() => import('../features/attendance/AttendanceCharts').then((m) => ({ default: m.AttendanceTrend })));
import { PunchRegister, type PunchRow } from '../features/attendance/PunchRegister';
import { cityLabel, wardLabel, zoneLabel } from '../lib/city';

const loadAll = async () => {
  const [workers, today, history] = await Promise.all([loadWorkers(), loadAttendanceToday(), loadHistory()]);
  return { workers, today, history };
};

function Kpi({ icon: Icon, label, value, to, viz, children }: { icon: LucideIcon; label: string; value: string; to: string; viz?: ReactNode; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Link
      to={to}
      preventScrollReset
      aria-label={`${value} ${label}. ${t('common.openRecords')}`}
      className="card-link flex min-w-0 flex-col rounded-card border border-t-4 border-line border-t-teal bg-gradient-to-b from-teal-wash to-card to-60% p-3.5 shadow-card hover:border-teal sm:p-5"
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-navy">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-ink text-white shadow-sm"><Icon className="size-4" /></span>
        {label}
      </span>
      <span className="mt-2 text-3xl font-extrabold tracking-tight text-navy tabular sm:text-4xl">{value}</span>
      {viz && <span className="mt-3">{viz}</span>}
      {children && <span className="mt-2 text-xs text-muted">{children}</span>}
    </Link>
  );
}

export default function AttendancePage() {
  const { t } = useTranslation();
  const data = useAsync(useCallback(loadAll, []));
  const [allZones, setAllZones] = useState(false);
  const [allWards, setAllWards] = useState(false);

  const view = useMemo(() => {
    if (!data) return null;
    const byId = new Map(data.today.map((r) => [r.workerId, r]));
    const rows: PunchRow[] = data.workers.map((w) => ({ worker: w, rec: byId.get(w.id)! }));
    const present = rows.filter((r) => r.rec.status === 'present');
    const crew = present.filter((r) => r.rec.punch?.method === 'face_crew');
    const outside = present.filter((r) => r.rec.punch && !r.rec.punch.insideGeofence);
    const supervisorsUsed = new Set(crew.map((r) => r.rec.punch!.markedBy)).size;

    // City attendance % per day, weighting each ward by its roll.
    const rolls = new Map(summary.attendance.map((a) => [a.wardId, a.total]));
    const rollSum = summary.attendance.reduce((s, a) => s + a.total, 0);
    const series = data.history[0].attendancePct.map((_, d) => ({
      d,
      pct: Math.round((data.history.reduce((s, h) => s + h.attendancePct[d] * (rolls.get(h.wardId) ?? 0), 0) / rollSum) * 10) / 10,
    }));
    return { rows, present, crew, outside, supervisorsUsed, series, minutes: present.map((r) => r.rec.punch!.m) };
  }, [data]);

  const total = summary.attendance.reduce((s, a) => s + a.total, 0) + summary.attendanceCityLevel.total;
  const rate = pct(view?.present.length ?? 0, total);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <PageHeader eyebrow={t('attendance.eyebrow')} title={`${cityLabel(t)} · ${t('attendance.title')}`} sub={t('attendance.sub')} />

      {!view ? (
        <Skeleton label={t('common.loading')} />
      ) : (
        <>
          <div id="att-kpis" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi
              icon={Users}
              label={t('attendance.kpi.rate')}
              value={fmtPct(view.present.length, total)}
              to="?#register"
              viz={<PeopleRow value={rate} rag={ragForAttendance(rate)} />}
            >
              <span className="flex flex-col items-start gap-1.5">
                <RagBadge rag={ragForAttendance(rate)} />
                {t('attendance.kpi.rateSub', { n: fmtInt(total) })}
              </span>
            </Kpi>
            <Kpi
              icon={UserCheck}
              label={t('attendance.kpi.present')}
              value={fmtInt(view.present.length)}
              to="?status=present#register"
              viz={<UnitGrid value={rate} rag={ragForAttendance(rate)} />}
            />
            <Kpi
              icon={UserX}
              label={t('attendance.kpi.absent')}
              value={fmtInt(total - view.present.length)}
              to="?status=absent#register"
              viz={<Ring value={100 - rate} />}
            >
              {t('attendance.kpi.absentSub')}
            </Kpi>
            <Kpi
              icon={ScanFace}
              label={t('attendance.kpi.crew')}
              value={fmtInt(view.crew.length)}
              to="?method=face_crew#register"
              viz={<Ring value={pct(view.crew.length, view.present.length)} />}
            >
              {t('attendance.kpi.crewSub', { n: view.supervisorsUsed })}
            </Kpi>
            <Kpi
              icon={MapPinOff}
              label={t('attendance.kpi.outside')}
              value={fmtInt(view.outside.length)}
              to="?geofence=outside#register"
              viz={<Ring value={pct(view.outside.length, view.present.length)} rag={view.outside.length ? 'amber' : 'green'} />}
            >
              {t('attendance.kpi.outsideSub')}
            </Kpi>
          </div>

          {view.outside.length > 0 && (
            <div className="flex flex-col gap-3 rounded-card border border-act/30 bg-rose-wash/60 p-4 sm:flex-row sm:items-center sm:p-5">
              <MapPinOff aria-hidden="true" className="size-6 shrink-0 text-rose-ink" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-navy">{t('attendance.callout.title', { n: view.outside.length })}</p>
                <p className="mt-0.5 text-sm">{t('attendance.callout.body')}</p>
              </div>
              <Link
                to="?geofence=outside#register"
                preventScrollReset
                className="self-start rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft sm:self-center"
              >
                {t('attendance.callout.action')}
              </Link>
            </div>
          )}

          <div>
            <div className="min-w-0">
              <Card icon={Users} id="by-zone" title={t('attendance.byZone')}>
                <BarList
                  wide
                  items={zones
                    .map((z) => {
                      const rows = summary.attendance.filter((a) => a.zoneId === z.id);
                      const tot = rows.reduce((s, a) => s + a.total, 0);
                      const pre = rows.reduce((s, a) => s + a.present, 0);
                      return {
                        key: z.id,
                        label: zoneLabel(z.n, t),
                        value: pct(pre, tot),
                        display: fmtPct(pre, tot),
                        sub: t('attendance.byZoneSub', { present: fmtInt(pre), total: fmtInt(tot) }),
                        rag: ragForAttendance(pct(pre, tot)),
                        to: `?zone=${z.id}#register`,
                      };
                    })
                    .sort((a, b) => a.value - b.value)
                    .slice(0, allZones ? undefined : TOP)}
                />
                <ShowAll all={allZones} total={zones.length} onToggle={() => setAllZones((v) => !v)} />
              </Card>
            </div>
          </div>

          <PunchRegister rows={view.rows} />

          <MoreDetail contains={t('more.attendance')}>
          <Suspense fallback={<p className="py-8 text-center text-muted">{t('common.loading')}</p>}>
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
              <CheckinChart minutes={view.minutes} />
              <AttendanceTrend series={view.series} />
            </div>
          </Suspense>
          <Card icon={Table2} id="att-wards" title={t('attendance.wards.title')} description={t('attendance.wards.body')}>
            <div className="scroll-hint -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <table className="data-table w-full min-w-[34rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                    <th scope="col" className="py-2 pr-3 text-left font-semibold">{t('attendance.wards.ward')}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">{t('attendance.wards.rate')}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">{t('attendance.wards.present')}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">{t('attendance.wards.absent')}</th>
                    <th scope="col" className="py-2 text-right font-semibold">{t('attendance.wards.total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...summary.attendance]
                    .sort((a, b) => a.present / a.total - b.present / b.total)
                    .slice(0, allWards ? undefined : TOP)
                    .map((a) => {
                      const ward = wardById.get(a.wardId)!;
                      const p = pct(a.present, a.total);
                      return (
                        <tr key={a.wardId} className="border-b border-line last:border-0">
                          <th scope="row" className="py-2 pr-3 text-left whitespace-nowrap">
                            <Link to={`?ward=${a.wardId}#register`} preventScrollReset className="font-semibold text-teal-ink hover:underline">
                              {wardLabel(ward.n, t)} · {zoneLabel(Number(ward.zoneId.slice(1)), t)}
                            </Link>
                          </th>
                          <td className="py-2 pr-3 text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <span className="font-semibold text-navy tabular">{fmtPct(a.present, a.total)}</span>
                              <RagBadge rag={ragForAttendance(p)} />
                            </span>
                          </td>
                          <td className="py-2 pr-3 text-right tabular">{fmtInt(a.present)}</td>
                          <td className="py-2 pr-3 text-right tabular">{fmtInt(a.total - a.present)}</td>
                          <td className="py-2 text-right tabular">{fmtInt(a.total)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <ShowAll all={allWards} total={summary.attendance.length} onToggle={() => setAllWards((v) => !v)} />
          </Card>
          </MoreDetail>
        </>
      )}
    </div>
  );
}
