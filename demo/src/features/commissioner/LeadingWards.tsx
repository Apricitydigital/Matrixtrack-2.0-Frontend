import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Award } from 'lucide-react';
import { fmtDec } from '../../lib/format';
import { rankedWards } from '../../lib/metrics';
import { Card } from '../../components/ui/Card';
import { wardLabel, zoneLabel } from '../../lib/city';

const TOP = 3;

/** Real "Leading wards": top three by ward score, with the full ranking one tap away. */
export function LeadingWards() {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const listId = useId();
  const ranked = rankedWards();
  const shown = all ? ranked : ranked.slice(0, TOP);
  return (
    <Card
      id="wards"
      eyebrow={t('commissioner.wards.eyebrow')}
      title={t('commissioner.wards.title')}
      aside={
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-expanded={all}
          aria-controls={listId}
          className="inline-flex items-center gap-1.5 rounded-md text-sm text-steel hover:text-navy hover:underline sm:text-base"
        >
          {all ? t('commissioner.wards.showLess') : t('commissioner.wards.viewAll')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      }
    >
      <ol id={listId} className="-my-2 divide-y divide-line">
        {shown.map((w) => (
          <li key={w.id}>
            <Link
              to={`/commissioner/ward/${w.id}`}
              className="flex items-center gap-4 rounded-md py-4 hover:bg-hero"
              aria-label={`${wardLabel(w.n, t)}, ${zoneLabel(Number(w.zoneId.slice(1)), t)}. ${t('commissioner.wards.rank', { n: w.rank })}. ${t('commissioner.wards.scoreLabel', { score: fmtDec(w.score) })}`}
            >
              <span aria-hidden="true" className="relative grid size-9 shrink-0 place-items-center text-amber-ink">
                <Award className="size-9 stroke-[1.25]" />
                <span className="absolute top-[0.45rem] text-xs leading-none font-bold tabular">{w.rank}</span>
              </span>
              <span aria-hidden="true" className="min-w-0 flex-1">
                <span className="block font-semibold text-steel">{wardLabel(w.n, t)}</span>
                <span className="block text-sm text-ink">{zoneLabel(Number(w.zoneId.slice(1)), t)}</span>
              </span>
              <span aria-hidden="true" className="text-right">
                <span className="block text-2xl font-medium text-score tabular">{fmtDec(w.score)}</span>
                <span className="block text-sm text-ink">{t('common.outOf100')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
