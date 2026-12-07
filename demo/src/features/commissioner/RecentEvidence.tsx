import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { summary } from '../../data';
import { photoFor } from '../../lib/photos';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { StatusPill } from '../../components/ui/StatusPill';

/** Real "Recent inspection evidence": a row of photo cards with beat, service and status. */
export function RecentEvidence() {
  const { t } = useTranslation();
  return (
    <Card
      id="evidence"
      eyebrow={t('commissioner.evidence.eyebrow')}
      title={t('commissioner.evidence.title')}
      aside={
        <Link to={recordsLink({ status: SUBMITTED })} className="inline-flex items-center gap-1.5 rounded-md text-sm text-steel hover:text-navy hover:underline sm:text-base">
          {t('commissioner.evidence.all')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      }
    >
      <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-5">
        {summary.recentEvidence.slice(0, 5).map((e) => (
          <li key={e.inspectionId} className="w-44 shrink-0 snap-start sm:w-auto">
            <Link to={`/commissioner/inspection/${e.inspectionId}`} aria-label={t('commissioner.evidence.open', { id: e.inspectionId })} className="group block rounded-xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-hero transition-shadow duration-200 group-hover:border-steel group-hover:shadow-card-hover">
                <img src={photoFor(e.module, e.status, e.ai)} alt="" loading="lazy" className="size-full object-cover" />
                <span className="absolute right-2 bottom-2 rounded-md bg-white/90 px-1.5 py-0.5 text-xs text-muted">
                  {t('commissioner.evidence.images', { count: e.photoCount })}
                </span>
              </div>
              <p className="mt-3 font-semibold text-steel">{t('places.beat', { n: e.beatN })}</p>
              <p className="mt-1 text-sm text-ink">{t(`modules.${e.module}`)}</p>
            </Link>
            <div className="mt-2">
              <StatusPill status={e.status} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
