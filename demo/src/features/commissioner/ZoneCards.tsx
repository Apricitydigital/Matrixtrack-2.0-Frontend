import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Layers, MapPin } from 'lucide-react';
import { fmtInt, fmtPct, pct } from '../../lib/format';
import { zoneTotals } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { StatLink } from '../../components/ui/StatLink';
import { ShowAll, TOP } from '../../components/ui/ShowAll';
import type { ModuleId } from '../../types';
import { zoneLabel } from '../../lib/city';

// Real zone colours (.zc[data-state]): target met = green, mid = blue, low = orange.
const state = (p: number) =>
  p >= 100 ? { bar: 'bg-good', ink: 'text-green-ink' } : p < 40 ? { bar: 'bg-orange', ink: 'text-orange-ink' } : { bar: 'bg-fixed', ink: 'text-fixed' };

/** Target vs reports received per zone. Decorative: the cards below carry every number. */
function ZoneChart({ rows }: { rows: { id: string; name: string; target: number; received: number }[] }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...rows.map((r) => Math.max(r.target, r.received)));
  const top = Math.ceil(max / 50) * 50;
  return (
    <div aria-hidden="true" className="rounded-xl border border-line p-4 sm:p-5">
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-steel">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-blue-soft" />{t('commissioner.zones.chartTarget')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-blue" />{t('commissioner.zones.chartReceived')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-good" />{t('commissioner.zones.chartMet')}</span>
      </p>
      <div className="mt-8 flex gap-3">
        <div className="flex h-64 flex-col justify-between pb-8 text-right text-sm text-muted tabular sm:text-base">
          <span>{fmtInt(top)}</span>
          <span>{fmtInt(top / 2)}</span>
          <span>0</span>
        </div>
        <div className="grid flex-1 gap-2 sm:gap-6" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
          {rows.map((r) => {
            const p = pct(r.received, r.target);
            return (
              <div key={r.id} className="flex flex-col items-center">
                <div className="relative flex h-56 w-full items-end justify-center border-b border-dashed border-line">
                  <span className="bar-y absolute inset-x-0 bottom-0 mx-auto w-[72%] rounded-t-xl bg-blue-soft" style={{ height: `${(r.target / top) * 100}%` }} />
                  <span className={`bar-y relative w-[44%] rounded-t-lg ${p >= 100 ? 'bg-good bg-gradient-to-t from-green-ink to-good' : 'bg-blue bg-gradient-to-t from-[#1d5eb0] to-blue'} shadow-[0_4px_12px_-4px_rgb(42_120_214/0.5)]`} style={{ height: `${(r.received / top) * 100}%` }} />
                  {/* With many zones on a phone the % labels would overlap; the cards below carry the numbers. */}
                  <span className={`absolute text-sm font-extrabold text-navy tabular sm:text-xl ${rows.length > 8 ? 'max-sm:hidden' : ''}`} style={{ bottom: `calc(${(Math.max(r.target, r.received) / top) * 100}% + 6px)` }}>
                    {Math.round(p)}%
                  </span>
                </div>
                <span className="mt-2 w-full text-center text-xs leading-tight break-words text-steel sm:truncate sm:text-lg">{r.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Real "Zone performance & ward inspection overview": chart plus one compact card per zone. */
export function ZoneCards({ module }: { module?: ModuleId }) {
  const { t } = useTranslation();
  const list = zoneTotals(module);
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, TOP);
  return (
    <Card
      id="zones"
      title={t('commissioner.zones.title')}
      aside={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-hero px-3 py-1 text-xs font-medium text-steel">
          <Layers aria-hidden="true" className="size-3.5" />
          {t('commissioner.zones.active', { n: list.length })}
        </span>
      }
    >
      {/* The chart shows the same zones as the cards, so cities with many zones stay readable. */}
      <ZoneChart rows={shown.map(({ zone, totals }) => ({ id: zone.id, name: zoneLabel(zone.n, t), target: totals.target, received: totals.received }))} />
      <ul className="mt-4 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {shown.map(({ zone, totals: tot }) => {
          const zoneName = zoneLabel(zone.n, t);
          const p = pct(tot.received, tot.target);
          const st = state(p);
          return (
            <li key={zone.id} className="flex flex-col rounded-xl border border-line p-3">
              <div className="flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="size-3.5 text-steel" />
                <h3 className="text-sm font-bold">{zoneName}</h3>
                <span className="ml-auto rounded-full bg-hero px-2 py-0.5 text-xs text-steel">{t('commissioner.zones.wards', { n: zone.wardIds.length })}</span>
              </div>
              <p className="mt-3 flex items-baseline justify-between gap-2">
                <span className="text-xs text-navy">{t('commissioner.zones.progress')}</span>
                <span className={`text-xl font-extrabold tabular ${st.ink}`}>{fmtPct(tot.received, tot.target)}</span>
              </p>
              <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-track">
                <span className={`bar-x block h-full rounded-full ${st.bar}`} style={{ width: `${Math.min(100, p)}%` }} />
              </span>
              <StatLink to={recordsLink({ zone: zone.id, module, status: SUBMITTED })} value={t('commissioner.zones.ofReports', { a: fmtInt(tot.received), b: fmtInt(tot.target) })} label={`${zoneName}: ${t('commissioner.zones.progress')}`} size="sm" className="mt-1.5 !text-xs !font-normal !text-steel" />
              <div className="mt-2.5 flex items-center justify-end gap-2 text-xs">
                <Link to={`/commissioner/zone/${zone.id}`} aria-label={t('commissioner.zones.open', { zone: zoneName })} className="inline-flex items-center rounded-md font-bold text-fixed hover:underline">
                  {t('commissioner.zones.details')}
                  <ChevronRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      <ShowAll all={all} total={list.length} onToggle={() => setAll((v) => !v)} />
    </Card>
  );
}
