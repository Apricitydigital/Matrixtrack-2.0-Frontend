import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { fmtInt, pct } from '../../lib/format';
import { totalsFor, type Scope } from '../../lib/metrics';
import { MODULE_ICON, MODULE_TINT } from '../../lib/modules';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { AsideLink } from '../../components/ui/AsideLink';
import { StatusTile } from '../../components/ui/StatusTile';
import { MODULE_IDS, type ModuleId } from '../../types';

const barFill = (p: number) => (p >= 75 ? 'bg-[#2fb37f]' : p >= 40 ? 'bg-fixed' : 'bg-orange');
const TILES = [
  ['cleaned', 'good', 'status.cleaned'],
  ['not_cleaned', 'act', 'status.not_cleaned'],
  ['pending_review', 'watch', 'commissioner.modules.waiting'],
] as const;

/** One simple card per service: how much was checked, and what was found. */
function ModuleCard({ module, scope }: { module: ModuleId; scope: Scope }) {
  const { t } = useTranslation();
  const tot = totalsFor({ ...scope, module });
  const Icon = MODULE_ICON[module];
  const place = { zone: scope.zoneId, ward: scope.wardId, module };
  const covered = pct(tot.uniqueInspected, tot.assets);
  const name = t(`modules.${module}`);

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card border border-line bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className={`grid size-9 shrink-0 place-items-center rounded-lg border border-line ${MODULE_TINT[module]}`}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h3 className="min-w-0 flex-1 font-semibold leading-tight">{name}</h3>
        <Link to={recordsLink({ ...place, status: SUBMITTED })} aria-label={`${name}: ${t('commissioner.modules.all')}`} className="rounded-md p-1 text-steel hover:text-navy">
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      <div>
        <p className="text-sm text-steel">
          <Link to={recordsLink({ ...place, view: 'assets', inspected: 'yes' })} className="font-semibold text-navy underline decoration-dotted underline-offset-4">
            {t('commissioner.modules.checkedLine', { n: fmtInt(tot.uniqueInspected), total: fmtInt(tot.assets) })}
          </Link>
        </p>
        <div role="progressbar" aria-label={`${name}: ${t('commissioner.modules.inspected')}`} aria-valuenow={Math.round(covered)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 rounded-full bg-track">
          <span className={`bar-x block h-full rounded-full ${barFill(covered)}`} style={{ width: `${Math.min(100, covered)}%` }} />
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-2">
        {TILES.map(([s, group, label]) => (
          <li key={s}>
            <StatusTile group={group} label={t(label)} value={fmtInt(tot.status[s])} to={recordsLink({ ...place, status: [s] })} />
          </li>
        ))}
      </ul>
    </li>
  );
}

/** "Each service at a glance": one card per service. */
export function ModulePerformance({ scope = {} }: { scope?: Scope }) {
  const { t } = useTranslation();
  const modules = scope.module ? [scope.module] : MODULE_IDS;
  return (
    <Card
      id="modules"
      title={t('commissioner.modules.title')}
      description={t('commissioner.modules.body')}
      aside={<AsideLink to={recordsLink({ zone: scope.zoneId, ward: scope.wardId, status: SUBMITTED })}>{t('commissioner.modules.all')}</AsideLink>}
    >
      <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">
        {modules.map((m) => (
          <ModuleCard key={m} module={m} scope={scope} />
        ))}
      </ul>
    </Card>
  );
}
