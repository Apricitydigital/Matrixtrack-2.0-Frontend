import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, CheckCheck, MapPin, Target, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { city, summary } from '../../data';
import { fmtDayShort, fmtDec, fmtInt, fmtPct, pct } from '../../lib/format';
import { attendanceFor, totalsFor, type Scope } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { DailyBars, PeopleRow, Segments, UnitGrid } from '../../components/ui/MiniViz';
import { StatLink, useCanOpen } from '../../components/ui/StatLink';

// Each headline card keeps its real accent colour, now as a tinted wash and a solid icon badge.
const TONE: Record<string, { wash: string; badge: string }> = {
  'border-t-teal': { wash: 'from-teal-wash', badge: 'bg-teal-ink' },
  'border-t-orange': { wash: 'from-[#fdeee3]', badge: 'bg-orange-ink' },
  'border-t-good': { wash: 'from-[#e6f5e6]', badge: 'bg-green-ink' },
  'border-t-fixed': { wash: 'from-[#e4effb]', badge: 'bg-blue' },
};

/** Real KPI card: icon + label, big number, a small chart, footer lines with a records arrow. */
function Kpi(props: { icon: LucideIcon; label: string; value: string; to: string; accent: string; viz?: ReactNode; foot: ReactNode }) {
  const { icon: Icon, label, value, to, accent, viz, foot } = props;
  const { t } = useTranslation();
  const open = useCanOpen(to);
  return (
    <div className={`flex min-w-0 flex-col rounded-card border border-t-4 border-line bg-gradient-to-b ${TONE[accent].wash} to-card to-60% p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5 ${accent}`}>
      <p className="flex items-center gap-2.5 text-sm font-semibold text-navy">
        <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl text-white shadow-sm ${TONE[accent].badge}`}>
          <Icon className="size-5" />
        </span>
        {label}
      </p>
      <div className="mt-2">
        <StatLink to={to} value={value} label={label} size="lg" />
      </div>
      <div className="mt-4 flex-1">{viz}</div>
      {open ? (
        <Link to={to} className="group mt-4 flex items-end gap-3 rounded-md text-xs text-ink" aria-label={`${label}: ${t('common.openRecords')}`}>
          <span className="min-w-0 flex-1 space-y-1">{foot}</span>
          <ArrowUpRight aria-hidden="true" className="mb-1 size-4 shrink-0 text-steel group-hover:text-navy" />
        </Link>
      ) : (
        <div className="mt-4 space-y-1 text-xs text-ink">{foot}</div>
      )}
    </div>
  );
}

/** The four headline cards of the real City Overview. */
export function KpiCards({ scope = {} }: { scope?: Scope }) {
  const { t, i18n } = useTranslation();
  const tot = totalsFor(scope);
  const att = attendanceFor(scope);
  const days = city.windowDays;
  const place = { zone: scope.zoneId, ward: scope.wardId };
  const coverage = pct(tot.uniqueInspected, tot.assets);
  const present = pct(att.present, att.total);
  const progress = pct(tot.received, tot.target);
  // Daily counts are city-wide in the demo data, so the bars show on the city view only.
  const daily = !scope.zoneId && !scope.wardId && !scope.module ? [...summary.daily].sort((a, b) => b.d - a.d) : [];
  const avg = daily.reduce((a, d) => a + d.received, 0) / Math.max(1, daily.length);
  const records = recordsLink({ ...place, status: SUBMITTED });

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        icon={CheckCheck}
        accent="border-t-teal"
        label={t('commissioner.kpi.inspections')}
        value={fmtInt(tot.received)}
        to={records}
        viz={
          daily.length > 0 && (
            <>
              <DailyBars values={daily.map((d) => d.received)} />
              <p className="mt-1.5 flex justify-between text-xs font-semibold text-navy">
                <span>{fmtDayShort(daily[0].d, i18n.language)}</span>
                <span>{t('commissioner.kpi.avg', { n: Math.round(avg) })}</span>
                <span>{fmtDayShort(daily[daily.length - 1].d, i18n.language)}</span>
              </p>
            </>
          )
        }
        foot={
          <>
            <span className="block">{t('commissioner.kpi.records', { n: fmtInt(tot.received), days })}</span>
            <span className="block">{t('commissioner.kpi.inventory', { n: fmtInt(tot.assets) })}</span>
          </>
        }
      />
      <Kpi
        icon={Target}
        accent="border-t-orange"
        label={t('commissioner.kpi.progress')}
        value={fmtPct(tot.received, tot.target)}
        to={records}
        viz={
          <>
            <Segments value={progress} />
            <p className="mt-2 text-xs text-muted tabular">
              {t('commissioner.kpi.progressSub', { received: fmtInt(tot.received), target: fmtInt(tot.target) })}
            </p>
          </>
        }
        foot={<span className="block">{t('commissioner.kpi.daysSelected', { days })}</span>}
      />
      <Kpi
        icon={MapPin}
        accent="border-t-good"
        label={t('commissioner.kpi.coverage')}
        value={fmtPct(tot.uniqueInspected, tot.assets)}
        to={recordsLink({ ...place, view: 'assets', inspected: 'yes' })}
        viz={
          <>
            <UnitGrid value={coverage} rag="green" className="max-w-56" />
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-sm bg-good" />
                {t('commissioner.kpi.inspectedLegend')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-sm bg-track" />
                {t('commissioner.kpi.notInspectedLegend')}
              </span>
            </p>
            <p className="mt-1 text-xs text-muted">{t('commissioner.kpi.square')}</p>
          </>
        }
        foot={
          <>
            <span className="block">{t('commissioner.kpi.uniqueLine', { n: fmtInt(tot.uniqueInspected), days })}</span>
            <span className="block">
              {t('commissioner.kpi.ofAssets', { assets: fmtInt(tot.assets), not: fmtInt(tot.assets - tot.uniqueInspected) })}
            </span>
          </>
        }
      />
      <Kpi
        icon={Users}
        accent="border-t-fixed"
        label={t('commissioner.kpi.attendance')}
        value={fmtPct(att.present, att.total)}
        to="/attendance"
        viz={
          <>
            <PeopleRow value={present} />
            <p className="mt-1.5 text-xs text-ink">{t('commissioner.kpi.ofTen', { n: fmtDec(present / 10) })}</p>
          </>
        }
        foot={<span className="block">{t('commissioner.kpi.attendanceSub', { present: fmtInt(att.present), absent: fmtInt(att.absent) })}</span>}
      />
    </div>
  );
}
