import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, CheckCheck, PenLine, ShieldCheck, type LucideIcon } from 'lucide-react';
import { fmtInt, fmtPct } from '../../lib/format';
import { totalsFor } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';

/** Real "User performance": Daroga, SI and IEC, each a share with its two counts. */
export function UserPerformance() {
  const { t } = useTranslation();
  const tot = totalsFor();
  const rows: { key: 'daroga' | 'si' | 'iec'; icon: LucideIcon; a: number; b: number; to: string }[] = [
    { key: 'daroga', icon: PenLine, a: tot.received, b: tot.target, to: recordsLink({ status: SUBMITTED }) },
    { key: 'si', icon: ShieldCheck, a: tot.siReviewed, b: tot.received, to: recordsLink({ si: 'reviewed' }) },
    { key: 'iec', icon: CheckCheck, a: tot.actionsTaken, b: tot.actionsRaised, to: recordsLink({ view: 'actions', stage: ['action_taken'] }) },
  ];
  return (
    <Card id="users" title={t('commissioner.users.title')}>
      <ul className="-my-2 divide-y divide-line">
        {rows.map(({ key, icon: Icon, a, b, to }) => (
          <li key={key}>
            <Link to={to} className="flex items-center gap-4 rounded-md py-4 hover:bg-hero">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line text-steel">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-steel">{t(`commissioner.users.role_${key}`)}</span>
                <span className="block text-sm text-navy">{t(`commissioner.users.${key}`)}</span>
                <span className="block text-sm text-ink tabular">{t('commissioner.users.line', { a: fmtInt(a), b: fmtInt(b) })}</span>
              </span>
              <span className="text-xl font-semibold text-steel tabular">{fmtPct(a, b)}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
