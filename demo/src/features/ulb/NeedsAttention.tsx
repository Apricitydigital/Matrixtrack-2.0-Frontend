import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { fmtInt } from '../../lib/format';
import { totalsFor } from '../../lib/metrics';
import { recordsLink } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import type { Action } from '../../types';

/** Real "Your next decisions · Needs your attention": four working links, each with its count. */
export function NeedsAttention({ actions }: { actions: Action[] | null }) {
  const { t } = useTranslation();
  const tot = totalsFor();
  const open = actions?.filter((a) => a.stage === 'action_required' || a.stage === 'escalated').length ?? null;
  const evidence = actions?.filter((a) => a.stage === 'evidence_submitted').length ?? null;
  const items = [
    { key: 'rejected', count: tot.status.not_cleaned, to: '#rejected' },
    { key: 'corrective', count: open, to: '#iec-queue' },
    { key: 'evidence', count: evidence, to: recordsLink({ view: 'actions', stage: ['evidence_submitted'] }) },
    { key: 'gaps', count: tot.assets - tot.uniqueInspected, to: recordsLink({ view: 'assets', inspected: 'no' }) },
  ] as const;

  return (
    <Card
      id="attention"
      className="border-t-4 border-t-watch"
      eyebrow={t('ulb.attention.eyebrow')}
      title={t('ulb.attention.title')}
      aside={<span className="text-sm text-ink sm:text-base">{t('ulb.attention.aside', { n: fmtInt(tot.received), m: fmtInt(tot.uniqueInspected) })}</span>}
    >
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {items.map(({ key, count, to }) => {
          const content = (
            <>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className="font-bold text-navy">{t(`ulb.attention.${key}.title`)}</span>
                  <span className="text-3xl font-extrabold tracking-tight text-navy tabular">{count === null ? '…' : fmtInt(count)}</span>
                </span>
                <span className="mt-0.5 block text-sm text-ink">{t(`ulb.attention.${key}.body`)}</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-navy" />
            </>
          );
          const cls = 'card-link flex h-full items-start gap-3 rounded-xl border border-l-4 border-line border-l-watch bg-card p-4 shadow-sm hover:border-watch';
          return (
            <li key={key}>
              {to.startsWith('#') ? (
                <a href={to} className={cls}>
                  {content}
                </a>
              ) : (
                <Link to={to} className={cls}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
