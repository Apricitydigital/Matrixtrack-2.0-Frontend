import { useCallback, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Camera } from 'lucide-react';
import { loadAssets, loadInspections, wardById, wards, zoneById } from '../data';
import { fmtDec } from '../lib/format';
import { latestByAsset } from '../lib/dots';
import { ragForScore } from '../lib/rag';
import { recordsLink, SUBMITTED } from '../lib/records';
import { useAsync } from '../lib/useAsync';
import { Breadcrumb } from '../components/layout/Breadcrumb';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { MoreDetail } from '../components/ui/MoreDetail';
import { RagBadge } from '../components/ui/RagBadge';
import { KpiCards } from '../features/commissioner/KpiCards';
import { CleanlinessSection } from '../features/commissioner/CleanlinessSection';
import { StatusOverview } from '../features/commissioner/StatusOverview';
import { ModulePerformance } from '../features/commissioner/ModulePerformance';
import { WardAssetMap } from '../features/ward/WardAssetMap';
import { BeatTable } from '../features/ward/BeatTable';
import { InspectionRows } from '../features/records/RecordLists';
import NotFoundPage from './NotFoundPage';
import { wardLabel, zoneLabel } from '../lib/city';
import { useAuth } from '../lib/auth';
import { isViewer } from '../lib/access';

const loadBoth = async () => {
  const [assets, inspections] = await Promise.all([loadAssets(), loadInspections()]);
  return { assets, inspections };
};

export default function WardPage() {
  const { t } = useTranslation();
  const { wardId = '' } = useParams();
  const ward = wardById.get(wardId);
  const data = useAsync(useCallback(loadBoth, []));
  // Viewer (sample ward only): scores, cleanliness and the map; no report rows or beat table.
  const full = !isViewer(useAuth().user?.role);

  const local = useMemo(() => {
    if (!data || !ward) return null;
    const assets = [...data.assets.values()].filter((a) => a.wardId === ward.id);
    const inspections = data.inspections.filter((i) => i.wardId === ward.id);
    const recent = inspections
      .sort((a, b) => a.at.d - b.at.d || b.at.m - a.at.m)
      .slice(0, 6);
    return { assets, inspections, latest: latestByAsset(inspections), recent };
  }, [data, ward]);

  if (!ward) return <NotFoundPage />;
  const zone = zoneById.get(ward.zoneId)!;
  const zoneName = zoneLabel(zone.n, t);
  const wardName = wardLabel(ward.n, t);
  const scope = { wardId: ward.id };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <Breadcrumb
        items={[
          { label: t('breadcrumb.city'), to: '/commissioner' },
          { label: zoneName, to: `/commissioner/zone/${zone.id}` },
          { label: wardName },
        ]}
      />
      <PageHeader eyebrow={t('ward.eyebrow')} title={t('ward.title', { ward: wardName, zone: zoneName })}>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-white">
            {t('ward.score')}: <span className="font-extrabold text-[#ffd58a] tabular">{fmtDec(ward.score)}</span> {t('common.outOf100')}
          </span>
          <RagBadge rag={ragForScore(ward.score)} />
          <span className="text-white/80">· {t('ward.rank', { rank: ward.rank, total: wards.length })}</span>
        </p>
      </PageHeader>
      <KpiCards scope={scope} />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <CleanlinessSection scope={scope} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <WardAssetMap ward={ward} assets={local?.assets ?? null} latest={local?.latest ?? null} />
        </div>
      </div>
      {full && <Card icon={Camera}
        id="recent"
        title={t('ward.recent')}
        aside={
          <Link
            to={recordsLink({ ward: ward.id, status: SUBMITTED })}
            className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-teal-ink hover:underline"
          >
            {t('ward.allReports')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
      >
        {local ? <InspectionRows rows={local.recent.slice(0, 4)} /> : <p className="text-muted">{t('common.loading')}</p>}
      </Card>}
      {full && <MoreDetail contains={t('more.ward')}>
        {local && <BeatTable ward={ward} assets={local.assets} inspections={local.inspections} />}
        <StatusOverview scope={scope} />
        <ModulePerformance scope={scope} />
      </MoreDetail>}
    </div>
  );
}
