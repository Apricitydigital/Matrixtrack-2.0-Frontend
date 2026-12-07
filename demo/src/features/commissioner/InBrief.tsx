import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import { city } from '../../data';
import { fmtInt, fmtPct } from '../../lib/format';
import { cleanRate, totalsFor, wardsByCleanliness } from '../../lib/metrics';
import { CLEAN_BANDS } from '../../config';
import { recordsLink } from '../../lib/records';
import { useDemoStore } from '../../state/DemoStore';
import { wardLabel } from '../../lib/city';

/** Three plain sentences for a senior officer: how clean, where to look, what is open. Every figure links to its records. */
export function InBrief() {
  const { t } = useTranslation();
  useDemoStore(); // re-render after demo changes on the ULB page
  const tot = totalsFor();
  const low = wardsByCleanliness().filter((w) => w.totals.siReviewed > 0 && w.rate < CLEAN_BANDS.amber);
  const open = tot.status.action_required + tot.status.escalated;
  const linkCls = 'font-semibold text-navy underline decoration-teal decoration-2 underline-offset-4 hover:text-teal-ink';

  return (
    <section id="in-brief-box" aria-labelledby="in-brief" className="rounded-card border border-line bg-gradient-to-br from-hero to-card p-5 sm:p-6">
      <h2 id="in-brief" className="text-eyebrow">
        {t('brief.title')}
      </h2>
      <ul className="mt-3 space-y-3 text-base sm:text-lg">
        <li className="flex gap-3">
          <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-teal-ink" />
          <span>
            <Link to={recordsLink({ si: 'reviewed' })} className={linkCls}>
              {fmtPct(tot.status.cleaned, tot.siReviewed)}
            </Link>{' '}
            {t('brief.clean', { days: city.windowDays, rate: Math.round(cleanRate(tot)) })}
          </span>
        </li>
        <li className="flex gap-3">
          <AlertTriangle aria-hidden="true" className="mt-1 size-5 shrink-0 text-amber-ink" />
          <span>
            {t('brief.lowWards', { count: low.length, pct: CLEAN_BANDS.amber })}{' '}
            {low.length > 0 && (
              <>
                {t('brief.startWith')}{' '}
                {low.slice(0, 3).map(({ ward }, i, arr) => (
                  <Fragment key={ward.id}>
                    <Link to={`/commissioner/ward/${ward.id}`} className={linkCls}>
                      {wardLabel(ward.n, t)}
                    </Link>
                    {i < arr.length - 2 ? ', ' : i === arr.length - 2 ? ` ${t('brief.and')} ` : '.'}
                  </Fragment>
                ))}
              </>
            )}
          </span>
        </li>
        <li className="flex gap-3">
          <Wrench aria-hidden="true" className="mt-1 size-5 shrink-0 text-rose-ink" />
          <span>
            <Link to={recordsLink({ status: ['action_required', 'escalated'] })} className={linkCls}>
              {t('brief.openCases', { n: fmtInt(open) })}
            </Link>{' '}
            {t('brief.openRest', { esc: fmtInt(tot.status.escalated), fixed: fmtInt(tot.actionsTaken) })}
          </span>
        </li>
      </ul>
    </section>
  );
}
