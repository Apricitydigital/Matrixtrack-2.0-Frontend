import { Skeleton } from '../components/ui/Skeleton';
import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, Camera, CircleCheck, FileText, MapPin, Sparkles } from 'lucide-react';
import { beatById, city, loadActions, loadAssets, loadInspections, wardById, zoneById } from '../data';
import { fmtDateTime } from '../lib/format';
import { personLabel } from '../lib/people';
import { photoFor } from '../lib/photos';
import { latestByAsset, dotState } from '../lib/dots';
import { useAsync } from '../lib/useAsync';
import { Breadcrumb } from '../components/layout/Breadcrumb';
import { Card } from '../components/ui/Card';
import { StatusPill } from '../components/ui/StatusPill';
import { ProgressBar } from '../components/ui/Bars';
import { AssetMap } from '../components/map/AssetMap';
import { distanceM } from '../components/map/geometry';
import { PhotoViewer } from '../features/inspection/PhotoViewer';
import { CaseTimeline } from '../features/inspection/CaseTimeline';
import { MODULE_ICON } from '../lib/modules';
import { useDemoStore } from '../state/DemoStore';
import { UlbDecision } from '../features/inspection/UlbDecision';
import { wardLabel, zoneLabel } from '../lib/city';

const loadAll = async () => {
  const [inspections, assets, actions] = await Promise.all([loadInspections(), loadAssets(), loadActions()]);
  return { inspections, assets, actions };
};

export default function InspectionPage() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();
  const data = useAsync(useCallback(loadAll, []));
  // Re-derive when the ULB officer marks this case in the demo.
  const { version } = useDemoStore();

  const found = useMemo(() => {
    if (!data) return null;
    const insp = data.inspections.find((i) => i.id === id);
    if (!insp) return undefined;
    const asset = data.assets.get(insp.assetId)!;
    const action = insp.actionId ? (data.actions.find((a) => a.id === insp.actionId) ?? null) : null;
    const wardAssets = [...data.assets.values()].filter((a) => a.wardId === insp.wardId);
    const latest = latestByAsset(data.inspections.filter((i) => i.wardId === insp.wardId));
    return { insp, asset, action, wardAssets, latest };
  }, [data, id, version]);

  if (found === null) return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8"><Skeleton label={t('inspection.loading')} /></div>;
  if (found === undefined) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-card border border-line bg-card p-6">
          <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
          <p className="mt-2">{t('inspection.notFound')}</p>
        </div>
      </div>
    );
  }

  const { insp, asset, action, wardAssets, latest } = found;
  const ward = wardById.get(insp.wardId)!;
  const zone = zoneById.get(insp.zoneId)!;
  const beat = beatById.get(insp.beatId)!;
  const zoneName = zoneLabel(zone.n, t);
  const wardName = wardLabel(ward.n, t);
  const moduleName = t(`modules.${insp.module}`);
  const Icon = MODULE_ICON[insp.module];
  const dist = distanceM(asset.pos, insp.pos);
  const lang = i18n.language;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <Breadcrumb
        items={[
          { label: t('breadcrumb.city'), to: '/commissioner' },
          { label: zoneName, to: `/commissioner/zone/${zone.id}` },
          { label: wardName, to: `/commissioner/ward/${ward.id}` },
          { label: insp.id },
        ]}
      />

      <header className="border-l-4 border-teal pl-4">
        <p className="text-eyebrow">{t('inspection.eyebrow')}</p>
        <h1 className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {insp.id}
          <StatusPill status={insp.status} />
        </h1>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <Icon aria-hidden="true" className="size-4 text-teal-ink" />
          {moduleName} · {asset.code} · {t('places.beat', { n: beat.n })}, {wardName}, {zoneName}
        </p>
      </header>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Evidence */}
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-7">
          <Card icon={Camera} id="photos" title={t('inspection.photos.title')} description={t('inspection.photos.note')}>
            <PhotoViewer
              src={photoFor(insp.module, insp.status, insp.ai.verdict)}
              count={insp.photoCount}
              altFor={(i) => t('inspection.photos.alt', { i, asset: asset.code, module: moduleName })}
            />
          </Card>
          <CaseTimeline insp={insp} asset={asset} action={action} />
        </div>

        {/* Facts and decisions */}
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-5">
          <Card icon={FileText} id="details" title={t('inspection.details.title')}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">{t('inspection.details.submitted')}</dt>
              <dd className="font-semibold text-navy">{fmtDateTime(insp.at, lang)}</dd>
              <dt className="text-muted">{t('inspection.details.daroga')}</dt>
              <dd className="font-semibold text-navy">{personLabel(insp.darogaId, t)}</dd>
              <dt className="text-muted">{t('inspection.details.asset')}</dt>
              <dd className="font-semibold text-navy">
                {asset.code} · {moduleName}
              </dd>
              <dt className="text-muted">{t('inspection.details.place')}</dt>
              <dd className="text-navy">
                {t('places.beat', { n: beat.n })} · {wardName} · {zoneName}
              </dd>
              <dt className="text-muted">{t('inspection.details.photos')}</dt>
              <dd className="text-navy tabular">{insp.photoCount}</dd>
            </dl>
          </Card>

          <Card icon={Sparkles} id="ai" title={t('inspection.ai.title')}>
            {insp.ai.verdict === 'awaiting' || insp.ai.confidence === null ? (
              <p className="text-sm">{t('inspection.ai.awaiting')}</p>
            ) : (
              <>
                <p className="text-lg font-semibold text-navy">{t(`ai.${insp.ai.verdict}`)}</p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex-1">
                    {/* Neutral fill: confidence is the model's estimate, not a status. */}
                    <ProgressBar value={insp.ai.confidence * 100} fill="bg-navy-soft" label={t('inspection.ai.confidence', { n: Math.round(insp.ai.confidence * 100) })} />
                  </div>
                  <span className="text-sm font-semibold text-navy tabular">
                    {t('inspection.ai.confidence', { n: Math.round(insp.ai.confidence * 100) })}
                  </span>
                </div>
              </>
            )}
            <p className="mt-3 text-xs text-muted">{t('inspection.ai.note')}</p>
          </Card>

          <Card icon={BadgeCheck} id="si" title={t('inspection.si.title')}>
            {insp.si ? (
              <>
                <StatusPill status={insp.si.result} />
                <p className="mt-2 text-sm">
                  {t('inspection.si.by', { si: personLabel(insp.si.siId, t), when: fmtDateTime(insp.si.at, lang) })}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {insp.si.inSample ? t('inspection.si.sample', { pct: city.rules.siSamplePct }) : t('inspection.si.extra')}
                </p>
              </>
            ) : (
              <>
                <StatusPill status="pending_review" />
                <p className="mt-2 text-sm">{t('inspection.si.pendingBody')}</p>
              </>
            )}
          </Card>

          <UlbDecision insp={insp} />

          <Card icon={MapPin} id="location" title={t('inspection.location.title')}>
            <AssetMap
              ward={ward}
              dots={wardAssets.map((a) => ({ asset: a, state: dotState(latest.get(a.id)) }))}
              label={t('inspection.location.mapLabel', { ward: wardName, asset: asset.code })}
              focus={{ center: asset.pos, half: 130 }}
              highlight={{
                asset,
                photo: insp.pos,
                photoLabel: t('inspection.location.photo'),
                assetLabel: t('inspection.location.asset'),
              }}
            />
            <ul className="mt-3 space-y-1.5 text-sm">
              <li className="flex items-center gap-2">
                <MapPin aria-hidden="true" className="size-4 text-act" />
                {t('inspection.location.distance', { m: dist })}
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block size-4 rounded-full border-2 border-dashed border-navy" />
                {t('inspection.location.asset')}
              </li>
              <li className="flex items-center gap-2 font-semibold text-teal-ink">
                <CircleCheck aria-hidden="true" className="size-4" />
                {t('inspection.location.inside')}
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
