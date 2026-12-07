import { useTranslation } from 'react-i18next';
import { city } from '../../data';
import { fmtInt } from '../../lib/format';
import { dotState } from '../../lib/dots';
import { Card } from '../../components/ui/Card';
import { AssetMap, type Dot, type DotState } from '../../components/map/AssetMap';
import type { Asset, Inspection, Ward } from '../../types';
import { MapIcon } from 'lucide-react';

const LEGEND: { state: DotState; swatch: string }[] = [
  { state: 'clean', swatch: 'bg-good' },
  { state: 'pending', swatch: 'bg-watch' },
  { state: 'notClean', swatch: 'bg-act' },
  { state: 'notVisited', swatch: 'bg-white border border-[#8796a0]' },
];

export function WardAssetMap({
  ward,
  assets,
  latest,
}: {
  ward: Ward;
  assets: Asset[] | null;
  latest: Map<string, Inspection> | null;
}) {
  const { t } = useTranslation();
  const dots: Dot[] =
    assets && latest
      ? assets.map((a) => {
          const l = latest.get(a.id);
          return { asset: a, state: dotState(l), to: l ? `/commissioner/inspection/${l.id}` : undefined };
        })
      : [];
  const counts = dots.reduce<Record<DotState, number>>(
    (acc, d) => ((acc[d.state] += 1), acc),
    { clean: 0, pending: 0, notClean: 0, notVisited: 0 },
  );
  const label = (s: DotState) => t(s === 'notVisited' ? 'ward.map.notVisited' : `ward.map.${s}`, { days: city.windowDays });

  return (
    <Card icon={MapIcon} id="asset-map" title={t('ward.map.title')} description={t('ward.map.body')}>
      {!assets ? (
        <p className="py-16 text-center text-muted">{t('ward.map.loading')}</p>
      ) : (
        <>
          <AssetMap ward={ward} dots={dots} label={t('ward.map.title')} />
          <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs min-[420px]:grid-cols-2">
            {LEGEND.map(({ state, swatch }) => (
              <li key={state} className="flex items-center gap-2">
                <span aria-hidden="true" className={`inline-block size-3 rounded-full ${swatch}`} />
                <span className="text-ink">{label(state)}</span>
                <span className="ml-auto font-semibold text-navy tabular min-[420px]:ml-0">{fmtInt(counts[state])}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
