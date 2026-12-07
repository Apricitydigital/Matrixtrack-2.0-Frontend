import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtPct, pct } from '../../lib/format';
import { cleanRate, totalsFor } from '../../lib/metrics';
import { ragForClean, ragForPct, ragForScore } from '../../lib/rag';
import { Card } from '../../components/ui/Card';
import { WardGridMap, type CellValue } from '../../components/map/WardGridMap';
import type { Ward } from '../../types';
import { MapIcon } from 'lucide-react';

type MapMetric = 'clean' | 'score' | 'coverage';
const METRICS: MapMetric[] = ['clean', 'score', 'coverage'];

function valueFor(metric: MapMetric, w: Ward): CellValue {
  const tot = totalsFor({ wardId: w.id });
  if (metric === 'score') return { display: fmtDec(w.score), rag: ragForScore(w.score) };
  if (metric === 'coverage') {
    return { display: fmtPct(tot.uniqueInspected, tot.assets).replace('.0%', '%'), rag: ragForPct(pct(tot.uniqueInspected, tot.assets)) };
  }
  if (!tot.siReviewed) return { display: '–', rag: null };
  return { display: `${Math.round(cleanRate(tot))}%`, rag: ragForClean(cleanRate(tot)) };
}

export function ZoneWardMap({ zoneId }: { zoneId: string }) {
  const { t } = useTranslation();
  const [metric, setMetric] = useState<MapMetric>('clean');
  return (
    <Card icon={MapIcon}
      id="ward-map"
      title={t('zone.map.title')}
      description={t('zone.map.body')}
      aside={
        <div role="group" aria-label={t('zone.map.colourBy')} className="inline-flex rounded-full border border-line bg-hero p-0.5">
          {METRICS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                metric === m ? 'bg-navy text-white' : 'text-navy hover:bg-white'
              }`}
            >
              {t(`zone.map.${m}`)}
            </button>
          ))}
        </div>
      }
    >
      <WardGridMap zoneId={zoneId} metricLabel={t(`zone.map.${metric}`)} valueFor={(w) => valueFor(metric, w)} />
    </Card>
  );
}
