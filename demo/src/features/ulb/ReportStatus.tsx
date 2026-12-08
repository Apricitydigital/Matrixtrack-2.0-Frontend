import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { fmtInt, fmtPct } from '../../lib/format';
import { totalsFor } from '../../lib/metrics';
import { GROUP_FILL, STATUS_GROUP } from '../../lib/rag';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { AsideLink } from '../../components/ui/AsideLink';
import { StackedBar } from '../../components/ui/Bars';
import type { ReportStatus as Status } from '../../types';

const ORDER: Status[] = ['cleaned', 'not_cleaned', 'pending_review', 'action_required', 'action_taken', 'escalated'];

/** Real ULB "Inspection activity · Current report status": one stacked bar and a row per status. */
export function ReportStatus() {
  const { t } = useTranslation();
  const tot = totalsFor();
  const all = tot.received;
  const link = (s: Status[]) => recordsLink({ status: s });
  return (
    <Card
      id="report-status"
      eyebrow={t('ulb.report.eyebrow')}
      title={t('ulb.report.title')}
      description={t('ulb.report.body', { n: fmtInt(all) })}
      aside={<AsideLink to={link(SUBMITTED)}>{t('ulb.report.all', { n: fmtInt(all) })}</AsideLink>}
    >
      <StackedBar
        label={ORDER.map((s) => `${t(`status.${s}`)} ${tot.status[s]}`).join(', ')}
        segments={ORDER.map((s) => ({ key: s, value: tot.status[s], fill: GROUP_FILL[STATUS_GROUP[s]], label: t(`status.${s}`), to: link([s]) }))}
        height="h-4"
      />
      <ul className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {ORDER.map((s) => (
          <li key={s} className="border-b border-line">
            <Link to={link([s])} className="flex items-center gap-3 rounded-md py-3 hover:bg-hero">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${GROUP_FILL[STATUS_GROUP[s]]}`} />
              <span className="min-w-0 flex-1 text-sm text-navy">{t(`status.${s}`)}</span>
              <span className="text-lg font-bold text-navy tabular">{fmtInt(tot.status[s])}</span>
              <span className="w-12 text-right text-sm text-ink tabular">{fmtPct(tot.status[s], all)}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-navy" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
