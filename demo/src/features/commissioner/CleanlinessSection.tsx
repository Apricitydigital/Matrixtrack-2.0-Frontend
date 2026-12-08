import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sparkles, Sprout, Trophy } from 'lucide-react';
import { wardById, wards, zones } from '../../data';
import { fmtInt, fmtPct } from '../../lib/format';
import { cleanCounts, cleanRate, totalsFor, withResult, type Scope } from '../../lib/metrics';
import { ragForClean } from '../../lib/rag';
import { recordsLink } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { Gauge } from '../../components/ui/MiniViz';
import { ShowAll, TOP } from '../../components/ui/ShowAll';
import { MODULE_IDS, type ModuleId, type Rag } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

type View = 'wards' | 'zones' | 'modules';

// Real band colours (.di-hero[data-band]): text, wash and the hero gradient.
const BAND: Record<Rag, { ink: string; wash: string; hero: string; pill: string }> = {
  green: { ink: 'text-green-ink', wash: 'bg-teal-wash', hero: 'from-teal-wash', pill: 'bg-green-ink' },
  amber: { ink: 'text-amber-ink', wash: 'bg-amber-wash', hero: 'from-amber-wash', pill: 'bg-amber-ink' },
  red: { ink: 'text-red-ink', wash: 'bg-rose-wash', hero: 'from-rose-wash', pill: 'bg-red-ink' },
};

function Toggle<T extends string>({ label, value, options, onChange, on }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; on: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-hero p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`tap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${value === v ? `${on} text-white` : 'text-ink hover:text-navy'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Clean (green) vs not clean (red) bar, as on the real hero and ranking rows. */
function CleanBar({ clean, notClean, height = 'h-2.5' }: { clean: number; notClean: number; height?: string }) {
  const total = clean + notClean || 1;
  return (
    <span aria-hidden="true" className={`bar-x flex w-full overflow-hidden rounded-full bg-track ${height}`}>
      <span className="bg-good" style={{ width: `${(clean / total) * 100}%` }} />
      <span className="bg-act" style={{ width: `${(notClean / total) * 100}%` }} />
    </span>
  );
}

interface Row {
  key: string;
  label: string;
  sub: string;
  rate: number;
  clean: number;
  notClean: number;
  to: string;
}

/** Real "Cleanliness insights": banded hero with gauge and SI / AI split, then a ranked list. */
export function CleanlinessSection({ scope = {} }: { scope?: Scope }) {
  const { t } = useTranslation();
  const tot = totalsFor(scope);
  const c = cleanCounts(tot);
  const rate = cleanRate(tot);
  const band = BAND[ragForClean(rate)];
  const place = { zone: scope.zoneId, ward: scope.wardId, module: scope.module };
  const zoneName = (id: string) => zoneLabel(Number(id.slice(1)), t);
  const views: [View, string][] = [
    ...(!scope.wardId ? ([['wards', t('cleanliness.views.wards')]] as [View, string][]) : []),
    ...(!scope.zoneId && !scope.wardId ? ([['zones', t('cleanliness.views.zones')]] as [View, string][]) : []),
    ...(!scope.module ? ([['modules', t('cleanliness.views.modules')]] as [View, string][]) : []),
  ];
  const [view, setView] = useState<View>(views[0][0]);
  const [order, setOrder] = useState<'worst' | 'best'>('best');
  const [picked, setPicked] = useState<ModuleId | ''>('');
  const [all, setAll] = useState(false);
  const module = scope.module ?? (picked || undefined);
  const shownView = views.some(([v]) => v === view) ? view : views[0][0];

  const row = (key: string, label: string, s: Scope, to: string, zone?: string): Row | null => {
    const x = totalsFor(s);
    const n = withResult(x);
    if (!n) return null;
    const cc = cleanCounts(x);
    const line = t('cleanliness.rowLine', { notClean: fmtInt(cc.notClean), checked: fmtInt(n) });
    return { key, label, sub: zone ? `${zone} · ${line}` : line, rate: cleanRate(x), clean: cc.clean, notClean: cc.notClean, to };
  };
  const rows = (
    shownView === 'wards'
      ? wards
          .filter((w) => !scope.zoneId || w.zoneId === scope.zoneId)
          .map((w) => row(w.id, wardLabel(w.n, t), { wardId: w.id, module }, `/commissioner/ward/${w.id}`, zoneName(w.zoneId)))
      : shownView === 'zones'
        ? zones.map((z) => row(z.id, zoneLabel(z.n, t), { zoneId: z.id, module }, `/commissioner/zone/${z.id}`))
        : MODULE_IDS.map((id) => row(id, t(`modules.${id}`), { ...scope, module: id }, recordsLink({ ...place, module: id })))
  )
    .filter((x): x is Row => x !== null)
    .sort((a, b) => (order === 'worst' ? a.rate - b.rate : b.rate - a.rate));
  const shown = all ? rows : rows.slice(0, TOP);

  // "Cleanest so far": the best service, and the best zone (city) or ward (zone).
  const best = (list: (Row | null)[]) => list.filter((x): x is Row => x !== null).sort((a, b) => b.rate - a.rate)[0];
  const bestModule = scope.module ? undefined : best(MODULE_IDS.map((id) => row(id, t(`modules.${id}`), { ...scope, module: id }, '')));
  const bestPlace = scope.wardId
    ? undefined
    : scope.zoneId
      ? best(wards.filter((w) => w.zoneId === scope.zoneId).map((w) => row(w.id, wardLabel(w.n, t), { wardId: w.id, module: scope.module }, '')))
      : best(zones.map((z) => row(z.id, zoneLabel(z.n, t), { zoneId: z.id, module: scope.module }, '')));

  const title = scope.wardId
    ? t('cleanliness.titleZone', { place: wardLabel(wardById.get(scope.wardId)!.n, t) })
    : scope.zoneId
      ? t('cleanliness.titleZone', { place: zoneName(scope.zoneId) })
      : t('cleanliness.title');
  const ink = (r: number) => BAND[ragForClean(r)].ink;
  const link = 'hover:text-navy hover:underline';
  const figure = (dot: string, n: number, label: string, sub: ReactNode) => (
    <div>
      <p className="flex items-baseline gap-1.5">
        <span aria-hidden="true" className={`size-2.5 self-center rounded-[3px] ${dot}`} />
        <span className="text-xl font-extrabold text-navy tabular">{fmtInt(n)}</span>
        <span className="text-xs text-ink">{label}</span>
      </p>
      <p className="mt-0.5 pl-4 text-xs text-muted tabular">{sub}</p>
    </div>
  );

  return (
    <Card icon={Sprout} id="cleanliness" eyebrow={t('cleanliness.eyebrow')} title={title} description={t('cleanliness.body')} className="overflow-hidden">
      <div className="space-y-4">
        <div id="cleanliness-hero" className={`flex flex-col gap-6 rounded-[18px] border border-line bg-gradient-to-br ${band.hero} to-card to-55% p-5 md:flex-row md:items-center`}>
          <div className="mx-auto w-56 shrink-0 text-center">
            <Gauge value={rate} rag={ragForClean(rate)}>
              <span className="block text-4xl font-extrabold tracking-tight text-navy tabular">{withResult(tot) ? fmtPct(c.clean, withResult(tot)) : '–'}</span>
            </Gauge>
            <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white ${band.pill}`}>{t('cleanliness.cleanWord')}</span>
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <h3 className="text-xl font-extrabold">{t('cleanliness.headline', { pct: fmtPct(c.clean, withResult(tot)) })}</h3>
            <p className="text-sm text-muted">{t('cleanliness.outOf', { n: fmtInt(tot.received), r: fmtInt(withResult(tot)) })}</p>
            <CleanBar clean={c.clean} notClean={c.notClean} height="h-3.5" />
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              {figure(
                'bg-good',
                c.clean,
                t('cleanliness.clean'),
                <>
                  <Link className={link} to={recordsLink({ ...place, status: ['cleaned'] })}>{t('cleanliness.si', { n: fmtInt(c.siClean) })}</Link>
                  {' · '}
                  <Link className={link} to={recordsLink({ ...place, status: ['pending_review'], ai: 'clean' })}>{t('cleanliness.ai', { n: fmtInt(c.aiClean) })}</Link>
                </>,
              )}
              {figure(
                'bg-act',
                c.notClean,
                t('cleanliness.notClean'),
                <>
                  <Link className={link} to={recordsLink({ ...place, status: ['not_cleaned', 'action_required', 'action_taken', 'escalated'] })}>{t('cleanliness.si', { n: fmtInt(c.siNot) })}</Link>
                  {' · '}
                  <Link className={link} to={recordsLink({ ...place, status: ['pending_review'], ai: 'not_cleaned' })}>{t('cleanliness.ai', { n: fmtInt(c.aiNot) })}</Link>
                </>,
              )}
              {figure(
                'bg-quiet',
                c.analysing,
                t('cleanliness.analysing'),
                <Link className={link} to={recordsLink({ ...place, status: ['pending_review'], ai: 'awaiting' })}>{t('cleanliness.analysingSub')}</Link>,
              )}
            </div>
            {(bestModule || bestPlace) && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <Trophy aria-hidden="true" className="size-3.5 text-green-ink" />
                {t('cleanliness.cleanest')}
                {bestModule && (
                  <span>
                    {bestModule.label} <b className={ink(bestModule.rate)}>{fmtPct(bestModule.rate, 100)}</b>
                  </span>
                )}
                {bestModule && bestPlace && t('cleanliness.and')}
                {bestPlace && (
                  <span>
                    {bestPlace.label} <b className={ink(bestPlace.rate)}>{fmtPct(bestPlace.rate, 100)}</b>
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-[18px] border border-line p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            {views.length > 1 && (
              <Toggle label={t('cleanliness.viewBy')} value={shownView} options={views} on="bg-fixed" onChange={(v) => { setView(v); setAll(false); }} />
            )}
            <Toggle label={t('cleanliness.orderBy')} value={order} options={[['best', t('cleanliness.best')], ['worst', t('cleanliness.worst')]]} on="bg-good" onChange={setOrder} />
            {shownView !== 'modules' && !scope.module && (
              <select
                aria-label={t('cleanliness.module')}
                value={picked}
                onChange={(e) => setPicked(e.target.value as ModuleId | '')}
                className="h-9 w-full rounded-lg border border-line bg-card px-3 text-sm text-navy sm:ml-auto sm:w-56"
              >
                <option value="">{t('cleanliness.allModules')}</option>
                {MODULE_IDS.map((id) => (
                  <option key={id} value={id}>{t(`modules.${id}`)}</option>
                ))}
              </select>
            )}
          </div>

          <ol className="mt-3 space-y-1">
            {shown.map((r, i) => (
              <li key={r.key}>
                <Link to={r.to} className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-3 rounded-xl px-2 py-2 hover:bg-hero sm:grid-cols-[1.75rem_minmax(8rem,15rem)_1fr_auto]">
                  <span className="grid size-6 place-items-center rounded-full border border-line text-xs font-semibold text-navy tabular">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-navy">{r.label}</span>
                    <span className="block truncate text-xs text-muted">{r.sub}</span>
                  </span>
                  <span className="hidden sm:block">
                    <CleanBar clean={r.clean} notClean={r.notClean} />
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold tabular ${BAND[ragForClean(r.rate)].wash} ${ink(r.rate)}`}>{fmtPct(r.rate, 100)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <ShowAll all={all} total={rows.length} onToggle={() => setAll((v) => !v)} />
        </div>
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
          <Sparkles aria-hidden="true" className="size-3.5" />
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-good" />{t('cleanliness.clean')}</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-act" />{t('cleanliness.notClean')}</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px] bg-quiet" />{t('cleanliness.analysing')}</span>
          <span>{t('cleanliness.bands')}</span>
        </p>
      </div>
    </Card>
  );
}
