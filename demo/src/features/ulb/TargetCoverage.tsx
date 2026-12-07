import { useTranslation } from 'react-i18next';
import { fmtInt, fmtPct } from '../../lib/format';
import { totalsFor } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { getTargetPct } from '../../state/mutations';
import { Card } from '../../components/ui/Card';
import { Metric } from '../../components/ui/Metric';

/** Real ULB "Inspections · Inspection target & coverage": six figures and the Daroga target rule. */
export function TargetCoverage() {
  const { t } = useTranslation();
  const tot = totalsFor();
  const figures = [
    { key: 'assets', value: fmtInt(tot.assets), to: recordsLink({ view: 'assets' }) },
    { key: 'target', value: fmtInt(tot.target) },
    { key: 'achieved', value: fmtInt(tot.received), to: recordsLink({ status: SUBMITTED }) },
    { key: 'coverage', value: fmtPct(tot.uniqueInspected, tot.assets), to: recordsLink({ view: 'assets', inspected: 'yes' }) },
    { key: 'unique', value: fmtInt(tot.uniqueInspected), to: recordsLink({ view: 'assets', inspected: 'yes' }) },
    { key: 'progress', value: fmtPct(tot.received, tot.target) },
  ];
  return (
    <Card id="target-coverage" eyebrow={t('ulb.coverage.eyebrow')} title={t('ulb.coverage.title')}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        {figures.map((f) => (
          <div key={f.key} className="border-l border-line pl-4">
            <Metric label={t(`ulb.coverage.${f.key}`)} value={f.value} to={f.to} />
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-line pt-4 text-sm text-ink">
        {t('ulb.coverage.rule', { pct: getTargetPct(), received: fmtInt(tot.received), target: fmtInt(tot.target) })}
      </p>
    </Card>
  );
}
