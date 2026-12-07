import { Skeleton } from '../components/ui/Skeleton';
import { lazy, Suspense, useCallback, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarCheck, Factory, Gauge, PackageCheck, Recycle, Workflow, type LucideIcon } from 'lucide-react';
import { loadPlants, zoneById } from '../data';
import { fmtDec, fmtInt, fmtPct, pct } from '../lib/format';
import { dailySeries, materialMix, plantTotals, sumTotals } from '../lib/plants';
import { useAsync } from '../lib/useAsync';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/Bars';
import { MoreDetail } from '../components/ui/MoreDetail';
import { MiniBars, Ring, UnitGrid } from '../components/ui/MiniViz';
import { ShowAll, TOP } from '../components/ui/ShowAll';
import { cityLabel, zoneLabel } from '../lib/city';

// The trend chart (and the chart library) loads only when the detail is opened.
const PlantTrend = lazy(() => import('../features/plants/PlantTrend').then((m) => ({ default: m.PlantTrend })));

const RANGES = [7, 30, 90] as const;
// Flow segments: recovered (validated green), reject (validated blue), loss (neutral grey remainder).
const FLOW = { recovered: 'bg-good', reject: 'bg-fixed', loss: 'bg-quiet' } as const;

function Kpi({ icon: Icon, label, value, sub, viz }: { icon: LucideIcon; label: string; value: string; sub?: string; viz?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-card border border-t-4 border-line border-t-teal bg-gradient-to-b from-teal-wash to-card to-60% p-3.5 shadow-card sm:p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-navy">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-ink text-white shadow-sm"><Icon className="size-4" /></span>
        {label}
      </p>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-navy tabular sm:text-4xl">{value}</p>
      {viz && <div className="mt-3">{viz}</div>}
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default function PlantsPage() {
  const { t } = useTranslation();
  const plants = useAsync(useCallback(loadPlants, []));
  const [params, setParams] = useSearchParams();
  const [allMix, setAllMix] = useState(false);
  const days = (RANGES as readonly number[]).includes(Number(params.get('days'))) ? Number(params.get('days')) : 7;
  const mt = (n: number) => t('plants.mt', { n: fmtDec(n) });

  const view = useMemo(() => {
    if (!plants) return null;
    const per = plants.map((p) => ({ plant: p, tot: plantTotals(p, days) }));
    const all = sumTotals(per.map((x) => x.tot));
    return { per, all, series: dailySeries(plants, days), mix: materialMix(plants, days) };
  }, [plants, days]);
  const reporting = view ? pct(view.all.reportedDays, view.all.days) : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <PageHeader eyebrow={t('plants.eyebrow')} title={`${cityLabel(t)} · ${t('plants.title')}`} sub={t('plants.body')}>
        <div role="group" aria-label={t('plants.range.label')} className="inline-flex rounded-full border border-line bg-card p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={days === r}
              onClick={() => setParams(r === 7 ? {} : { days: String(r) }, { replace: true, preventScrollReset: true })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${days === r ? 'bg-navy text-white' : 'text-navy hover:bg-hero'}`}
            >
              {t(`plants.range.d${r}`)}
            </button>
          ))}
        </div>
      </PageHeader>

      {!view ? (
        <Skeleton label={t('common.loading')} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi icon={Factory} label={t('plants.kpi.received')} value={mt(view.all.receivedMt)} viz={<MiniBars values={view.series.slice(-30).map((d) => d.received)} />} />
            <Kpi icon={Recycle} label={t('plants.kpi.recovered')} value={mt(view.all.recoveredMt)} viz={<MiniBars values={view.series.slice(-30).map((d) => d.recovered)} rag="green" />} />
            <Kpi
              icon={Gauge}
              label={t('plants.kpi.recovery')}
              value={fmtPct(view.all.recoveredMt, view.all.receivedMt)}
              viz={<Ring value={pct(view.all.recoveredMt, view.all.receivedMt)} />}
            />
            <Kpi
              icon={CalendarCheck}
              label={t('plants.kpi.reporting')}
              value={fmtPct(view.all.reportedDays, view.all.days)}
              sub={t('plants.kpi.reportingSub', { a: fmtInt(view.all.reportedDays), b: fmtInt(view.all.days) })}
              viz={<UnitGrid value={reporting} rag={reporting >= 95 ? 'green' : reporting >= 85 ? 'amber' : 'red'} />}
            />
          </div>

          {view.all.days > view.all.reportedDays && (
            <p className="flex items-start gap-2 rounded-card border border-watch/50 bg-amber-wash p-4 text-sm text-navy">
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-ink" />
              {t('plants.gaps', { n: fmtInt(view.all.days - view.all.reportedDays) })}
            </p>
          )}

          <Card icon={Factory} id="plant-cards" title={t('plants.cards.title')} description={t('plants.cards.caveat')}>
            <ul className="grid gap-3 md:grid-cols-3">
              {view.per.map(({ plant: p, tot }) => {
                const reporting = pct(tot.reportedDays, tot.days);
                const load = tot.reportedDays ? tot.receivedMt / tot.reportedDays / p.capacityMt : 0;
                return (
                  <li key={p.id} className="flex flex-col rounded-card border border-line p-4">
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">{t(`plants.cards.kinds.${p.kind}`)}</p>
                    <h3 className="mt-1 text-lg font-bold">
                      {t('plants.cards.name', { n: p.n })}
                      <span className="text-sm font-normal text-muted"> · {zoneLabel(zoneById.get(p.zoneId)!.n, t)}</span>
                    </h3>
                    <dl className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <dt className="text-xs text-muted">{t('plants.kpi.received')}</dt>
                        <dd className="text-lg font-bold text-navy tabular">{mt(tot.receivedMt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">{t('plants.kpi.recovered')}</dt>
                        <dd className="text-lg font-bold text-navy tabular">{mt(tot.recoveredMt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">{t('plants.kpi.recovery')}</dt>
                        <dd className="font-semibold text-navy tabular">{fmtPct(tot.recoveredMt, tot.receivedMt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">{t('plants.kpi.reject')}</dt>
                        <dd className="font-semibold text-navy tabular">{mt(tot.rejectMt)}</dd>
                      </div>
                    </dl>
                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-muted">{t('plants.cards.reportingDays')}</span>
                        <span className="font-semibold text-navy tabular">
                          {tot.reportedDays} / {tot.days}
                        </span>
                      </div>
                      <ProgressBar
                        value={reporting}
                        fill={reporting >= 95 ? 'bg-good' : reporting >= 85 ? 'bg-watch' : 'bg-act'}
                        label={`${t('plants.cards.name', { n: p.n })}: ${t('plants.cards.reportingDays')}`}
                      />
                    </div>
                    <p className="mt-3 text-xs text-muted">{t('plants.cards.capacity', { n: p.capacityMt })}</p>
                    <p className="text-xs text-muted">{t('plants.cards.load', { pct: `${Math.round(load * 100)}%` })}</p>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card icon={Workflow} id="flow" title={t('plants.flow.title')} description={t('plants.flow.body')}>
            <p className="text-sm text-ink">{t('plants.kpi.received')}</p>
            <p className="text-3xl font-bold text-navy tabular">{mt(view.all.receivedMt)}</p>
            <div className="mt-3 flex h-4 w-full gap-0.5" role="img" aria-label={`${t('plants.kpi.recovered')} ${mt(view.all.recoveredMt)}, ${t('plants.kpi.reject')} ${mt(view.all.rejectMt)}, ${t('plants.kpi.loss')} ${mt(view.all.lossMt)}`}>
              {(['recovered', 'reject', 'loss'] as const).map((k, i, arr) => (
                <span
                  key={k}
                  className={`${FLOW[k]} ${i === 0 ? 'rounded-l' : ''} ${i === arr.length - 1 ? 'rounded-r' : ''}`}
                  style={{ flexGrow: view.all[`${k}Mt`], flexBasis: 0 }}
                />
              ))}
            </div>
            <ul className="mt-4 space-y-2">
              {(['recovered', 'reject', 'loss'] as const).map((k) => (
                <li key={k} className="flex items-center gap-2 text-sm">
                  <span aria-hidden="true" className={`size-2.5 rounded-sm ${FLOW[k]}`} />
                  <span className="flex-1">{t(`plants.kpi.${k}`)}</span>
                  <span className="font-semibold text-navy tabular">{mt(view.all[`${k}Mt`])}</span>
                  <span className="w-14 text-right text-xs text-muted tabular">{fmtPct(view.all[`${k}Mt`], view.all.receivedMt)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <MoreDetail contains={t('more.plants')}>
          <Suspense fallback={<p className="py-8 text-center text-muted">{t('common.loading')}</p>}>
            <PlantTrend series={view.series} />
          </Suspense>

          <Card icon={PackageCheck} id="mix" title={t('plants.mix.title')} description={t('plants.mix.body')}>
            <table className="data-table w-full text-sm">
              <thead>
                <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
                  <th scope="col" className="py-2 pr-3 text-left font-semibold">{t('plants.mix.material')}</th>
                  <th scope="col" className="w-2/5 py-2 pr-3 font-semibold"><span className="sr-only">{t('plants.mix.share')}</span></th>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">{t('plants.mix.quantity')}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{t('plants.mix.share')}</th>
                </tr>
              </thead>
              <tbody>
                {view.mix.slice(0, allMix ? undefined : TOP).map((m) => (
                  <tr key={m.key} className="border-b border-line last:border-0">
                    <th scope="row" className="py-2 pr-3 text-left font-medium text-navy">{t(`plants.mix.materials.${m.key}`)}</th>
                    <td className="py-2 pr-3" aria-hidden="true">
                      <div className="h-2 w-full overflow-hidden rounded bg-track">
                        <div className="h-full rounded bg-navy-soft" style={{ width: `${pct(m.mt, view.mix[0].mt)}%` }} />
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-right text-navy tabular">{fmtDec(m.mt)}</td>
                    <td className="py-2 text-right text-muted tabular">{fmtPct(m.mt, view.all.recoveredMt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ShowAll all={allMix} total={view.mix.length} onToggle={() => setAllMix((v) => !v)} />
          </Card>
          </MoreDetail>
        </>
      )}
    </div>
  );
}
