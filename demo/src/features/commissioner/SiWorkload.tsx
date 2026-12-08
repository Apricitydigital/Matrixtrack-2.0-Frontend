import { useTranslation } from 'react-i18next';
import { city } from '../../data';
import { fmtInt } from '../../lib/format';
import { totalsFor } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { EdgeTile } from '../../components/ui/EdgeTile';

/** Real "SI review workload": four tiles and the sampling rule. */
export function SiWorkload() {
  const { t } = useTranslation();
  const tot = totalsFor();
  const pct = city.rules.siSamplePct;
  return (
    <Card id="si" eyebrow={t('commissioner.si.eyebrow')} title={t('commissioner.si.title')}>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <EdgeTile label={t('commissioner.si.received')} value={fmtInt(tot.received)} to={recordsLink({ status: SUBMITTED })} />
        <EdgeTile label={t('commissioner.si.sample', { pct })} value={fmtInt(tot.siSampleTarget)} />
        <EdgeTile label={t('commissioner.si.reviewed')} value={fmtInt(tot.siReviewed)} to={recordsLink({ si: 'reviewed' })} />
        <EdgeTile label={t('commissioner.si.pending')} value={fmtInt(tot.status.pending_review)} to={recordsLink({ status: ['pending_review'] })} edge="watch" />
      </div>
      <p className="mt-5 border-t border-line pt-4 text-sm sm:text-base">{t('commissioner.si.note', { pct })}</p>
    </Card>
  );
}
