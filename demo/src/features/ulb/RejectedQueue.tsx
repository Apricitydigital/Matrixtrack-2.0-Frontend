import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardX, Send } from 'lucide-react';
import { beatById, wardById, zoneById } from '../../data';
import { fmtDateTime } from '../../lib/format';
import { personLabel } from '../../lib/people';
import { photoFor } from '../../lib/photos';
import { iecForZone } from '../../state/mutations';
import { useDemoStore } from '../../state/DemoStore';
import { Card } from '../../components/ui/Card';
import type { Inspection } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

const PAGE = 4;

/** Reports the SI marked Not cleaned, waiting for the ULB officer. "Mark action required" sends them to the IEC officer. */
export function RejectedQueue({ inspections }: { inspections: Inspection[] | null }) {
  const { t, i18n } = useTranslation();
  const { version, markActionRequired } = useDemoStore();
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const rows = useMemo(
    () =>
      (inspections ?? [])
        .filter((i) => i.status === 'not_cleaned' && i.si)
        .sort((a, b) => a.si!.at.d - b.si!.at.d || b.si!.at.m - a.si!.at.m),
    // version: the list changes in place when a case is marked
    [inspections, version],
  );

  const onMark = async (insp: Inspection) => {
    setBusy(insp.id);
    const action = await markActionRequired(insp.id);
    setBusy(null);
    if (action) {
      setMessage(t('ulb.rejected.sent', { id: insp.id, iec: personLabel(action.iecOfficerId, t) }));
    }
  };

  return (
    <Card icon={ClipboardX} id="rejected" eyebrow={t('ulb.rejected.eyebrow')} title={t('ulb.rejected.title')} description={t('ulb.rejected.body')}>
      <p role="status" className={message ? 'mb-3 rounded-lg bg-teal-wash px-3 py-2 text-sm font-semibold text-teal-ink' : 'sr-only'}>
        {message}
      </p>
      {inspections && rows.length === 0 && <p className="rounded-lg bg-hero p-4 text-sm">{t('ulb.rejected.empty')}</p>}
      <ul className="space-y-2">
        {rows.slice(0, shown).map((i) => {
          const ward = wardById.get(i.wardId)!;
          const zone = zoneById.get(i.zoneId)!;
          return (
            <li key={i.id} className="flex flex-col gap-3 rounded-card border border-line p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <img src={photoFor(i.module, i.status, i.ai.verdict)} alt="" className="h-14 w-18 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="font-semibold text-navy">
                    {i.id} <span className="font-normal text-muted">· {t(`modules.${i.module}`)}</span>
                  </p>
                  <p className="text-sm">
                    {zoneLabel(zone.n, t)} · {wardLabel(ward.n, t)} · {t('places.beat', { n: beatById.get(i.beatId)!.n })}
                  </p>
                  <p className="text-xs text-muted">
                    {t('ulb.rejected.siLine', { si: personLabel(i.si!.siId, t), when: fmtDateTime(i.si!.at, i18n.language) })}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  to={`/commissioner/inspection/${i.id}`}
                  className="tap rounded-full border border-line px-3 py-2 text-sm font-semibold text-navy hover:bg-hero"
                >
                  {t('ulb.rejected.view')}
                </Link>
                <button
                  type="button"
                  disabled={busy === i.id}
                  onClick={() => onMark(i)}
                  aria-describedby={`${i.id}-iec`}
                  className="tap inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60"
                >
                  <Send aria-hidden="true" className="size-4" />
                  {busy === i.id ? t('ulb.rejected.marking') : t('ulb.rejected.mark')}
                </button>
                <span id={`${i.id}-iec`} className="sr-only">
                  {personLabel(iecForZone(zone.n), t)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mt-3 rounded-md text-sm font-semibold text-teal-ink hover:underline"
        >
          {t('ulb.rejected.showMore', { n: Math.min(PAGE, rows.length - shown) })}
        </button>
      )}
    </Card>
  );
}
