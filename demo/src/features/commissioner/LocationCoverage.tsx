import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { city, wards } from '../../data';
import { fmtDay, fmtInt, fmtPct } from '../../lib/format';
import { totalsFor, type Scope } from '../../lib/metrics';
import { recordsLink } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { Donut } from '../../components/ui/MiniViz';
import { EdgeTile } from '../../components/ui/EdgeTile';

/** Real "Inspections & location coverage": overall donut panel plus four register tiles. */
export function LocationCoverage({ scope = {} }: { scope?: Scope }) {
  const { t, i18n } = useTranslation();
  const tot = totalsFor(scope);
  const days = city.windowDays;
  const notVisited = tot.assets - tot.uniqueInspected;
  const place = { zone: scope.zoneId, ward: scope.wardId, module: scope.module };
  const yes = recordsLink({ ...place, view: 'assets', inspected: 'yes' });
  const no = recordsLink({ ...place, view: 'assets', inspected: 'no' });
  const all = recordsLink({ ...place, view: 'assets' });
  const wardCount = scope.wardId ? 1 : wards.filter((w) => !scope.zoneId || w.zoneId === scope.zoneId).length;
  const covered = fmtPct(tot.uniqueInspected, tot.assets);
  return (
    <Card
      id="coverage"
      eyebrow={t('commissioner.coverage.eyebrow')}
      title={t('commissioner.coverage.title')}
      description={t('commissioner.coverage.body', { from: fmtDay(days, i18n.language), to: fmtDay(1, i18n.language), n: wardCount })}
      aside={
        <Link to={all} className="tap inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-navy hover:bg-hero">
          {t('commissioner.coverage.details')}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-l-[3px] border-line border-l-fixed bg-hero/60 p-4 sm:p-5">
          <p className="text-xs font-bold tracking-[0.1em] text-steel uppercase">{t('commissioner.coverage.overall')}</p>
          <div className="mt-3 flex flex-wrap items-center gap-5">
            <Donut parts={[{ value: tot.uniqueInspected, fill: 'var(--color-fixed)' }, { value: notVisited, fill: '#f3dcae' }]} className="size-36">
              <span className="text-2xl font-extrabold text-navy tabular">{covered}</span>
              <span className="text-xs text-muted">{t('commissioner.coverage.coveredWord')}</span>
            </Donut>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to={yes} className="inline-flex items-center gap-2 font-semibold text-fixed hover:underline">
                  <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-fixed" />
                  {t('commissioner.coverage.covered')} · {fmtInt(tot.uniqueInspected)}
                </Link>
              </li>
              <li>
                <Link to={no} className="inline-flex items-center gap-2 font-semibold text-amber-ink hover:underline">
                  <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-[#f3dcae]" />
                  {t('commissioner.coverage.notCovered')} · {fmtInt(notVisited)}
                </Link>
              </li>
            </ul>
          </div>
          <p className="mt-3 text-xs text-muted">{t('commissioner.coverage.caption')}</p>
        </div>
        <div className="grid gap-3 min-[480px]:grid-cols-2">
          <EdgeTile label={t('commissioner.coverage.registered')} value={fmtInt(tot.assets)} to={all} sub={t('commissioner.coverage.registeredSub')} />
          <EdgeTile edge="fixed" label={t('commissioner.coverage.covered')} value={fmtInt(tot.uniqueInspected)} to={yes} sub={t('commissioner.coverage.inspectedSub', { pct: covered })} />
          <EdgeTile edge="watch" label={t('commissioner.coverage.notCovered')} value={fmtInt(notVisited)} to={no} sub={t('commissioner.coverage.notYetSub')} />
          <EdgeTile label={t('commissioner.coverage.notInRegister')} value="0" sub={t('commissioner.coverage.notInRegisterSub')} />
        </div>
      </div>
    </Card>
  );
}
