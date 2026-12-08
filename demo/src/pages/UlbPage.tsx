import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { city, loadActions, loadInspections } from '../data';
import { fmtDay } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { useDemoStore } from '../state/DemoStore';
import { PageHeader } from '../components/layout/PageHeader';
import { MoreDetail } from '../components/ui/MoreDetail';
import { ZoneCards } from '../features/commissioner/ZoneCards';
import { SiWorkload } from '../features/commissioner/SiWorkload';
import { AiSuggestions } from '../features/commissioner/AiSuggestions';
import { ModulePerformance } from '../features/commissioner/ModulePerformance';
import { UserPerformance } from '../features/commissioner/UserPerformance';
import { NeedsAttention } from '../features/ulb/NeedsAttention';
import { TargetPanel } from '../features/ulb/TargetPanel';
import { ReportStatus } from '../features/ulb/ReportStatus';
import { TargetCoverage } from '../features/ulb/TargetCoverage';
import { RejectedQueue } from '../features/ulb/RejectedQueue';
import { IecQueue } from '../features/ulb/IecQueue';
import { WardFollowUp, ZoneFollowUp } from '../features/ulb/FollowUpSections';
import { cityLabel } from '../lib/city';

const loadQueues = async () => {
  const [inspections, actions] = await Promise.all([loadInspections(), loadActions()]);
  return { inspections, actions };
};

/**
 * ULB officer Operations Dashboard, laid out like the real one. Above the fold: target, zones,
 * report status, then the officer's next decisions and the two working queues (demo extras).
 */
export default function UlbPage() {
  const { t, i18n } = useTranslation();
  // Subscribing to the store re-renders every section when the officer changes something.
  const { version } = useDemoStore();
  const data = useAsync(useCallback(loadQueues, []));
  const days = city.windowDays;

  return (
    <div className="stagger mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8" data-version={version}>
      <PageHeader
        eyebrow={t('ulb.eyebrow', { city: cityLabel(t) })}
        title={t('ulb.title')}
        sub={t('ulb.sub', { from: fmtDay(days, i18n.language), to: fmtDay(1, i18n.language) })}
      />
      <TargetPanel />
      <ZoneCards />
      <ReportStatus />
      <NeedsAttention actions={data?.actions ?? null} />
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <RejectedQueue inspections={data?.inspections ?? null} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <IecQueue actions={data?.actions ?? null} />
        </div>
      </div>
      <MoreDetail contains={t('more.ulb')}>
        <SiWorkload />
        <AiSuggestions />
        <TargetCoverage />
        <ModulePerformance />
        <ZoneFollowUp />
        <WardFollowUp />
        <UserPerformance />
      </MoreDetail>
    </div>
  );
}
