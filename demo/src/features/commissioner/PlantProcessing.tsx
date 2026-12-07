import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowUpRight, Factory } from 'lucide-react';
import { summary } from '../../data';
import { fmtDec, fmtPct } from '../../lib/format';
import { Card } from '../../components/ui/Card';

/** Real "Plant & Processing": plants reporting, recovery, received → recovered. */
export function PlantProcessing() {
  const { t } = useTranslation();
  const p = summary.plants;
  return (
    <Card
      id="plants"
      eyebrow={t('commissioner.plants.eyebrow')}
      title={t('commissioner.plants.title')}
      aside={
        <Link to="/plants" aria-label={t('commissioner.plants.open')} className="rounded-md text-steel hover:text-navy">
          <ArrowUpRight aria-hidden="true" className="size-5" />
        </Link>
      }
    >
      <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <Factory aria-hidden="true" className="size-6 text-teal-ink" />
          <p className="mt-2 text-navy">
            <span className="text-3xl font-bold tabular">{p.reporting}</span>
            <span className="text-lg tabular">/ {p.total}</span>
          </p>
          <p className="mt-1 text-sm sm:text-base">{t('commissioner.plants.reporting')}</p>
        </div>
        <div className="pt-6 text-center">
          <p className="text-2xl font-medium text-steel tabular">{fmtPct(p.recoveredMt, p.receivedMt)}</p>
          <p className="text-sm">{t('commissioner.plants.recovery')}</p>
        </div>
      </div>
      <div className="flex items-end justify-between gap-4 border-b border-line py-5">
        <div>
          <p className="text-sm text-ink sm:text-base">{t('commissioner.plants.received')}</p>
          <p className="text-xl font-bold text-navy tabular">
            {fmtDec(p.receivedMt)} <span className="text-sm font-normal">{t('commissioner.plants.mtUnit')}</span>
          </p>
        </div>
        <ArrowRight aria-hidden="true" className="mb-2 size-4 text-quiet" />
        <div className="text-right">
          <p className="text-sm text-ink sm:text-base">{t('commissioner.plants.recovered')}</p>
          <p className="text-xl font-bold text-navy tabular">
            {fmtDec(p.recoveredMt)} <span className="text-sm font-normal">{t('commissioner.plants.mtUnit')}</span>
          </p>
        </div>
      </div>
      <Link to="/plants" className="-mb-1 flex items-center justify-between gap-2 rounded-md pt-4 text-base text-navy hover:underline">
        {t('commissioner.plants.open')}
        <ArrowRight aria-hidden="true" className="size-4 text-steel" />
      </Link>
    </Card>
  );
}
