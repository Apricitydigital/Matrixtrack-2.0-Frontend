import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { fmtInt } from '../../lib/format';
import { totalsFor, type Scope } from '../../lib/metrics';
import { recordsLink } from '../../lib/records';
import { Card } from '../../components/ui/Card';

/** Real "ULB Action required & IEC Action taken": two tiles, number at the right. */
export function ActionFollowUp({ scope = {} }: { scope?: Scope }) {
  const { t } = useTranslation();
  const tot = totalsFor(scope);
  const place = { zone: scope.zoneId, ward: scope.wardId, module: scope.module };
  const tiles = [
    { key: 'raised', n: tot.actionsRaised, to: recordsLink({ ...place, view: 'actions' }), edge: 'border-l-rose' },
    { key: 'taken', n: tot.actionsTaken, to: recordsLink({ ...place, view: 'actions', stage: ['action_taken'] }), edge: 'border-l-amber' },
  ];
  return (
    <Card id="actions" eyebrow={t('commissioner.actions.eyebrow')} title={t('commissioner.actions.title')}>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {tiles.map(({ key, n, to, edge }) => (
          <Link
            key={key}
            to={to}
            aria-label={`${t(`commissioner.actions.${key}`)}: ${fmtInt(n)}. ${t('common.openRecords')}`}
            className={`flex items-center justify-between gap-3 rounded-xl border border-l-[3px] border-line px-5 py-4 hover:bg-hero ${edge}`}
          >
            <span className="text-base text-ink sm:text-lg">{t(`commissioner.actions.${key}`)}</span>
            <span className="text-2xl font-semibold text-steel tabular">{fmtInt(n)}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
