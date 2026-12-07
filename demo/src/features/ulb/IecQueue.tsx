import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronRight, Wrench } from 'lucide-react';
import { city, wardById, zoneById } from '../../data';
import { fmtDateTime } from '../../lib/format';
import { personLabel } from '../../lib/people';
import { recordsLink } from '../../lib/records';
import { markedThisVisit } from '../../state/mutations';
import { useDemoStore } from '../../state/DemoStore';
import { Card } from '../../components/ui/Card';
import type { Action } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

const PAGE = 4;

/** Open cases with IEC officers: Action required and Escalated. Cases marked in this visit appear first. */
export function IecQueue({ actions }: { actions: Action[] | null }) {
  const { t, i18n } = useTranslation();
  const { version } = useDemoStore();
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => {
    const raisedAt = (a: Action) => a.events[0].at;
    return (actions ?? [])
      .filter((a) => a.stage === 'action_required' || a.stage === 'escalated')
      .sort((a, b) => {
        const ma = markedThisVisit.has(a.inspectionId) ? 0 : 1;
        const mb = markedThisVisit.has(b.inspectionId) ? 0 : 1;
        return ma - mb || raisedAt(a).d - raisedAt(b).d || raisedAt(b).m - raisedAt(a).m;
      });
  }, [actions, version]);

  return (
    <Card icon={Wrench}
      id="iec-queue"
      eyebrow={t('ulb.iec.eyebrow')}
      title={t('ulb.iec.title')}
      description={t('ulb.iec.body', { days: city.rules.escalateAfterDays })}
      aside={
        <Link
          to={recordsLink({ view: 'actions' })}
          className="tap inline-flex items-center gap-1 rounded-md text-sm font-semibold text-teal-ink hover:underline"
        >
          {t('ulb.iec.all')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      }
    >
      {actions && rows.length === 0 && <p className="rounded-lg bg-hero p-4 text-sm">{t('ulb.iec.empty')}</p>}
      <ul className="space-y-2">
        {rows.slice(0, shown).map((a) => {
          const isNew = markedThisVisit.has(a.inspectionId);
          const escalated = a.stage === 'escalated';
          return (
            <li key={a.id}>
              <Link
                to={`/commissioner/inspection/${a.inspectionId}`}
                className={`flex items-center gap-3 rounded-card border p-3 hover:border-teal ${isNew ? 'border-teal bg-teal-wash/50' : 'border-line'}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-navy">
                    {a.inspectionId}
                    {isNew && (
                      <span className="rounded-full bg-teal-ink px-2 py-0.5 text-xs font-semibold text-white">{t('ulb.iec.new')}</span>
                    )}
                    <span className={`text-xs font-semibold ${escalated ? 'text-rose-ink' : 'text-amber-ink'}`}>
                      {t(`records.stages.${a.stage}`)}
                    </span>
                  </p>
                  <p className="text-sm">
                    {t(`modules.${a.module}`)} · {wardLabel(wardById.get(a.wardId)!.n, t)},{' '}
                    {zoneLabel(zoneById.get(a.zoneId)!.n, t)}
                  </p>
                  <p className="text-xs text-muted">
                    {personLabel(a.iecOfficerId, t)} · {t('ulb.iec.raised', { when: fmtDateTime(a.events[0].at, i18n.language) })}
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
      {rows.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="tap mt-3 rounded-md text-sm font-semibold text-teal-ink hover:underline"
        >
          {t('ulb.iec.showMore', { n: Math.min(PAGE, rows.length - shown) })}
        </button>
      )}
    </Card>
  );
}
