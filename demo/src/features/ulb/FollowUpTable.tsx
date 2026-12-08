import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { ArrowUpRight } from 'lucide-react';
import { fmtInt, fmtPct } from '../../lib/format';
import { wardById, zones } from '../../data';
import { openActions, stillNeeded, totalsFor, zoneScoreAverage, type Scope, type Totals } from '../../lib/metrics';
import { ragForScore } from '../../lib/rag';
import { recordsLink, SUBMITTED, type RecordFilter } from '../../lib/records';
import { StatLink } from '../../components/ui/StatLink';

export interface FollowUpRow {
  key: string;
  label: string;
  /** Zone or ward page. */
  to: string;
  scope: Scope;
}

type Place = Partial<RecordFilter>;
type Render = (tot: Totals, p: Place, label: string, t: TFunction) => ReactNode;

// A linked number in a column colour.
const num = (value: string, to: string, label: string, cls = '!text-navy') => (
  <StatLink to={to} value={value} label={label} size="sm" className={`!font-semibold ${cls}`} />
);

// Score out of 100 on a band-coloured chip, with the rank beside it.
const SCORE_CHIP = { green: 'bg-teal-wash text-green-ink', amber: 'bg-amber-wash text-amber-ink', red: 'bg-rose-wash text-rose-ink' } as const;
function Score({ score, rank, t }: { score: number; rank: number; t: TFunction }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={`rounded-md px-2 py-0.5 font-bold tabular ${SCORE_CHIP[ragForScore(score)]}`}>{Math.round(score)}</span>
      <span className="text-xs text-muted tabular">{t('ulb.cols.rankShort', { n: rank })}</span>
    </span>
  );
}
const zoneRanks = () => [...zones].sort((a, b) => zoneScoreAverage(b.id) - zoneScoreAverage(a.id)).map((z) => z.id);

const COLUMNS = {
  zoneScore: (_x, p, _l, t) => <Score score={zoneScoreAverage(p.zone!)} rank={zoneRanks().indexOf(p.zone!) + 1} t={t} />,
  wardScore: (_x, p, _l, t) => {
    const w = wardById.get(p.ward!)!;
    return <Score score={w.score} rank={w.rank} t={t} />;
  },
  progress: (x, p, l) => num(fmtPct(x.received, x.target), recordsLink({ ...p, status: SUBMITTED }), l),
  needed: (x) => <span className="font-semibold text-navy tabular">{fmtInt(stillNeeded(x))}</span>,
  coverage: (x, p, l) => num(fmtPct(x.uniqueInspected, x.assets), recordsLink({ ...p, view: 'assets', inspected: 'yes' }), l),
  cleaned: (x, p, l) => num(fmtInt(x.status.cleaned), recordsLink({ ...p, status: ['cleaned'] }), l, '!text-green-ink'),
  notCleaned: (x, p, l) => num(fmtInt(x.status.not_cleaned), recordsLink({ ...p, status: ['not_cleaned'] }), l, '!text-red-ink'),
  pending: (x, p, l) => num(fmtInt(x.status.pending_review), recordsLink({ ...p, status: ['pending_review'] }), l, '!text-amber-ink'),
  open: (x, p, l) => num(fmtInt(openActions(x)), recordsLink({ ...p, status: ['action_required', 'escalated'] }), l, '!text-red-ink'),
} satisfies Record<string, Render>;

export type FollowUpCol = keyof typeof COLUMNS;

/** Follow-up table for zones or wards. Scrolls sideways on phones with the area column pinned. */
export function FollowUpTable({ rows, caption, cols, areaHead = 'area' }: { rows: FollowUpRow[]; caption: string; cols: FollowUpCol[]; areaHead?: string }) {
  const { t } = useTranslation();
  return (
    <div className="scroll-hint -mx-5 overflow-x-auto sm:-mx-6">
      <table className="data-table w-full min-w-[36rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="sticky left-0 z-10 px-5 py-3 text-left sm:px-6">
              {t(`ulb.cols.${areaHead}`)}
            </th>
            {cols.map((c) => (
              <th key={c} scope="col" className="px-3 py-3 text-left">
                {t(`ulb.cols.${c}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, label, to, scope }) => {
            const tot = totalsFor(scope);
            const p: Place = { zone: scope.zoneId, ward: scope.wardId };
            return (
              <tr key={key} className="border-b border-line last:border-0">
                <th scope="row" className="sticky left-0 z-10 bg-card px-5 py-3 text-left sm:px-6">
                  <Link to={to} className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-steel hover:underline">
                    {label}
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                  </Link>
                </th>
                {cols.map((c) => (
                  <td key={c} className="px-3 py-3 align-middle">
                    {COLUMNS[c](tot, p, `${label}: ${t(`ulb.cols.${c}`)}`, t)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
