import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { zoneById } from '../data';
import { Breadcrumb } from '../components/layout/Breadcrumb';
import { PageHeader } from '../components/layout/PageHeader';
import { MoreDetail } from '../components/ui/MoreDetail';
import { KpiCards } from '../features/commissioner/KpiCards';
import { CleanlinessSection } from '../features/commissioner/CleanlinessSection';
import { StatusOverview } from '../features/commissioner/StatusOverview';
import { ModulePerformance } from '../features/commissioner/ModulePerformance';
import { LocationCoverage } from '../features/commissioner/LocationCoverage';
import { ZoneWardMap } from '../features/zone/ZoneWardMap';
import { ZoneWardTable } from '../features/zone/ZoneWardTable';
import NotFoundPage from './NotFoundPage';
import { zoneLabel } from '../lib/city';

export default function ZonePage() {
  const { t } = useTranslation();
  const { zoneId = '' } = useParams();
  const zone = zoneById.get(zoneId);
  if (!zone) return <NotFoundPage />;
  const scope = { zoneId: zone.id };
  const zoneName = zoneLabel(zone.n, t);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <Breadcrumb items={[{ label: t('breadcrumb.city'), to: '/commissioner' }, { label: zoneName }]} />
      <PageHeader eyebrow={t('zone.eyebrow')} title={t('zone.title', { zone: zoneName, n: zone.wardIds.length })} />
      <KpiCards scope={scope} />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <CleanlinessSection scope={scope} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <ZoneWardMap zoneId={zone.id} />
        </div>
      </div>
      <MoreDetail contains={t('more.zone')}>
        <ZoneWardTable zoneId={zone.id} />
        <LocationCoverage scope={scope} />
        <StatusOverview scope={scope} />
        <ModulePerformance scope={scope} />
      </MoreDetail>
    </div>
  );
}
