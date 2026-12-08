import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/layout/PageHeader';
import { MoreDetail } from '../components/ui/MoreDetail';
import { DecisionPack } from '../features/commissioner/DecisionPack';
import { InBrief } from '../features/commissioner/InBrief';
import { FilterBar } from '../features/commissioner/FilterBar';
import { KpiCards } from '../features/commissioner/KpiCards';
import { CleanlinessSection } from '../features/commissioner/CleanlinessSection';
import { StatusOverview } from '../features/commissioner/StatusOverview';
import { ModulePerformance } from '../features/commissioner/ModulePerformance';
import { ZoneCards } from '../features/commissioner/ZoneCards';
import { LocationCoverage } from '../features/commissioner/LocationCoverage';
import { UserPerformance } from '../features/commissioner/UserPerformance';
import { LeadingWards } from '../features/commissioner/LeadingWards';
import { PlantProcessing } from '../features/commissioner/PlantProcessing';
import { RecentEvidence } from '../features/commissioner/RecentEvidence';
import { WardFollowUp, ZoneFollowUp } from '../features/ulb/FollowUpSections';
import type { ModuleId } from '../types';
import { cityLabel } from '../lib/city';
import { useAuth } from '../lib/auth';
import { isViewer } from '../lib/access';

/**
 * Commissioner City Overview, laid out like the live Matrix Track 2.0 page.
 * The zone overview is pulled above the fold; everything after it keeps the live order.
 */
export default function CommissionerPage() {
  const { t } = useTranslation();
  const [module, setModule] = useState<ModuleId | ''>('');
  const m = module || undefined;
  const scope = { module: m };
  // Viewer: headline cards, cleanliness and zone cards only (the server does not send the rest).
  const full = !isViewer(useAuth().user?.role);
  return (
    <div className="stagger mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <PageHeader eyebrow={t('commissioner.eyebrow')} title={t('commissioner.title', { city: cityLabel(t) })} sub={t('commissioner.sub')} />
      {full && <DecisionPack />}
      {full && <InBrief />}
      <FilterBar module={module} onModule={setModule} />
      <KpiCards scope={scope} />
      <CleanlinessSection key={module} scope={scope} />
      <ZoneCards module={m} />
      {full && <MoreDetail contains={t('more.commissioner')}>
        <LocationCoverage scope={scope} />
        <StatusOverview scope={scope} />
        <ModulePerformance scope={scope} />
        <ZoneFollowUp variant="commissioner" module={m} />
        <WardFollowUp variant="commissioner" module={m} />
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          <UserPerformance />
          <LeadingWards />
        </div>
        <PlantProcessing />
        <RecentEvidence />
      </MoreDetail>}
    </div>
  );
}
