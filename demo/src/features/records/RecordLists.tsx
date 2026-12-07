import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { beatById, city, wardById } from '../../data';
import { fmtDateTime } from '../../lib/format';
import { MODULE_ICON } from '../../lib/modules';
import { personLabel } from '../../lib/people';
import { StatusPill } from '../../components/ui/StatusPill';
import type { Action, Asset, Inspection } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

const rowCls =
  'flex items-center gap-3 rounded-card border border-line bg-card p-3 hover:border-teal sm:p-4';

function Place({ wardId, beatId }: { wardId: string; beatId?: string }) {
  const { t } = useTranslation();
  const ward = wardById.get(wardId)!;
  const beat = beatId ? beatById.get(beatId) : undefined;
  return (
    <>
      {zoneLabel(Number(ward.zoneId.slice(1)), t)} · {wardLabel(ward.n, t)}
      {beat && <> · {t('places.beat', { n: beat.n })}</>}
    </>
  );
}

export function InspectionRows({ rows }: { rows: Inspection[] }) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="space-y-2">
      {rows.map((i) => {
        const Icon = MODULE_ICON[i.module];
        return (
          <li key={i.id}>
            <Link to={`/commissioner/inspection/${i.id}`} className={rowCls}>
              <Icon aria-hidden="true" className="hidden size-5 shrink-0 text-muted min-[420px]:block" />
              <div className="grid min-w-0 flex-1 gap-1 md:grid-cols-[1.1fr_1.4fr_1fr_auto] md:items-center md:gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-navy">{i.id}</p>
                  <p className="text-xs text-muted">{t(`modules.${i.module}`)}</p>
                </div>
                <div className="min-w-0 text-sm">
                  <p>
                    <Place wardId={i.wardId} beatId={i.beatId} />
                  </p>
                  <p className="text-xs text-muted">
                    {personLabel(i.darogaId, t)} · {fmtDateTime(i.at, i18n.language)}
                  </p>
                </div>
                <p className="text-xs text-muted">
                  <span className="block text-ink">{t(`ai.${i.ai.verdict}`)}</span>
                  {i.ai.confidence !== null && t('records.confidence', { n: Math.round(i.ai.confidence * 100) })}
                </p>
                <div>
                  <StatusPill status={i.status} />
                </div>
              </div>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AssetRows({ rows, lastSeen }: { rows: Asset[]; lastSeen: Map<string, Inspection> }) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="space-y-2">
      {rows.map((a) => {
        const Icon = MODULE_ICON[a.module];
        const last = lastSeen.get(a.id);
        const body = (
          <>
            <Icon aria-hidden="true" className="hidden size-5 shrink-0 text-muted min-[420px]:block" />
            <div className="grid min-w-0 flex-1 gap-1 md:grid-cols-[1fr_1.4fr_1.4fr] md:items-center md:gap-4">
              <div>
                <p className="font-semibold text-navy">{a.code}</p>
                <p className="text-xs text-muted">{t(`modules.${a.module}`)}</p>
              </div>
              <p className="text-sm">
                <Place wardId={a.wardId} beatId={a.beatId} />
              </p>
              <p className={`text-xs ${last ? 'text-teal-ink' : 'font-semibold text-amber-ink'}`}>
                {last
                  ? t('records.lastInspected', { when: fmtDateTime(last.at, i18n.language) })
                  : t('records.neverInspected', { days: city.windowDays })}
              </p>
            </div>
            {last && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />}
          </>
        );
        return (
          <li key={a.id}>
            {last ? (
              <Link to={`/commissioner/inspection/${last.id}`} className={rowCls}>
                {body}
              </Link>
            ) : (
              <div className={rowCls.replace('hover:border-teal', '')}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ActionRows({ rows }: { rows: Action[] }) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="space-y-2">
      {rows.map((a) => {
        const Icon = MODULE_ICON[a.module];
        const stageStyle =
          a.stage === 'action_taken'
            ? 'text-teal-ink'
            : a.stage === 'escalated'
              ? 'text-rose-ink'
              : 'text-amber-ink';
        return (
          <li key={a.id}>
            <Link to={`/commissioner/inspection/${a.inspectionId}`} className={rowCls}>
              <Icon aria-hidden="true" className="hidden size-5 shrink-0 text-muted min-[420px]:block" />
              <div className="grid min-w-0 flex-1 gap-1 md:grid-cols-[1fr_1.4fr_1.2fr] md:items-center md:gap-4">
                <div>
                  <p className="font-semibold text-navy">{a.id}</p>
                  <p className="text-xs text-muted">
                    {a.inspectionId} · {t(`modules.${a.module}`)}
                  </p>
                </div>
                <div className="text-sm">
                  <p>
                    <Place wardId={a.wardId} />
                  </p>
                  <p className="text-xs text-muted">
                    {personLabel(a.iecOfficerId, t)} · {t('records.raised', { when: fmtDateTime(a.events[0].at, i18n.language) })}
                  </p>
                </div>
                <p className={`text-sm font-semibold ${stageStyle}`}>{t(`records.stages.${a.stage}`)}</p>
              </div>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
