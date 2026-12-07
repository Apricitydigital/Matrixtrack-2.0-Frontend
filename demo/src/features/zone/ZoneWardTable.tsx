import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { fmtDec, fmtInt, fmtPct } from '../../lib/format';
import { attendanceFor, needsAction, wardsByCleanliness } from '../../lib/metrics';
import { ragForClean } from '../../lib/rag';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { RagBadge } from '../../components/ui/RagBadge';
import { StatLink } from '../../components/ui/StatLink';
import { ShowAll, TOP } from '../../components/ui/ShowAll';
import { Table2 } from 'lucide-react';
import { wardLabel } from '../../lib/city';

/** Wards of a zone, least clean first. Table on wide screens, cards on phones. */
export function ZoneWardTable({ zoneId }: { zoneId: string }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const list = wardsByCleanliness({ zoneId });
  const rows = (all ? list : list.slice(0, TOP)).map((r) => ({ ...r, att: attendanceFor({ wardId: r.ward.id }) }));
  const cols = ['ward', 'clean', 'score', 'progress', 'coverage', 'pending', 'needsAction', 'attendance'] as const;

  return (
    <Card icon={Table2} id="zone-wards" title={t('zone.wards.title')} description={t('zone.wards.body')}>
      {/* Phone: cards */}
      <ul className="space-y-2 md:hidden">
        {rows.map(({ ward, totals: tot, rate, att }) => {
          const name = wardLabel(ward.n, t);
          return (
            <li key={ward.id} className="rounded-card border border-line p-3">
              <div className="flex items-center gap-2">
                <Link to={`/commissioner/ward/${ward.id}`} className="font-semibold text-teal-ink hover:underline">
                  {name}
                </Link>
                {tot.siReviewed > 0 && <RagBadge rag={ragForClean(rate)} className="ml-auto" />}
              </div>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-muted">{t('zone.wards.clean')}</dt>
                  <dd>
                    <StatLink to={recordsLink({ ward: ward.id, si: 'reviewed' })} value={fmtPct(tot.status.cleaned, tot.siReviewed)} label={`${name}: ${t('zone.wards.clean')}`} size="sm" />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t('zone.wards.score')}</dt>
                  <dd className="text-base font-semibold text-navy tabular">{fmtDec(ward.score)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t('zone.wards.progress')}</dt>
                  <dd>
                    <StatLink to={recordsLink({ ward: ward.id, status: SUBMITTED })} value={fmtPct(tot.received, tot.target)} label={`${name}: ${t('zone.wards.progress')}`} size="sm" />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t('zone.wards.pending')}</dt>
                  <dd>
                    <StatLink to={recordsLink({ ward: ward.id, status: ['pending_review'] })} value={fmtInt(tot.status.pending_review)} label={`${name}: ${t('zone.wards.pending')}`} size="sm" />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t('zone.wards.needsAction')}</dt>
                  <dd>
                    <StatLink to={recordsLink({ ward: ward.id, status: ['not_cleaned', 'action_required', 'escalated'] })} value={fmtInt(needsAction(tot))} label={`${name}: ${t('zone.wards.needsAction')}`} size="sm" />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t('zone.wards.attendance')}</dt>
                  <dd className="text-base font-semibold text-navy tabular">{fmtPct(att.present, att.total)}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>

      {/* Wide: table */}
      <div className="scroll-hint hidden overflow-x-auto md:block">
        <table className="data-table w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
              {cols.map((c) => (
                <th key={c} scope="col" className={`py-2 pr-3 font-semibold ${c === 'ward' ? '' : 'text-right'}`}>
                  {t(`zone.wards.${c}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ ward, totals: tot, rate, att }) => {
              const name = wardLabel(ward.n, t);
              return (
                <tr key={ward.id} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2.5 pr-3 text-left">
                    <Link to={`/commissioner/ward/${ward.id}`} className="font-semibold text-teal-ink hover:underline">
                      {name}
                    </Link>
                  </th>
                  <td className="py-2.5 pr-3 text-right">
                    <span className="inline-flex items-center gap-2">
                      <StatLink to={recordsLink({ ward: ward.id, si: 'reviewed' })} value={fmtPct(tot.status.cleaned, tot.siReviewed)} label={`${name}: ${t('zone.wards.clean')}`} size="sm" />
                      {tot.siReviewed > 0 && <RagBadge rag={ragForClean(rate)} />}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right font-semibold text-navy tabular">{fmtDec(ward.score)}</td>
                  <td className="py-2.5 pr-3 text-right">
                    <StatLink to={recordsLink({ ward: ward.id, status: SUBMITTED })} value={fmtPct(tot.received, tot.target)} label={`${name}: ${t('zone.wards.progress')}`} size="sm" />
                  </td>
                  <td className="py-2.5 pr-3 text-right">
                    <StatLink to={recordsLink({ ward: ward.id, view: 'assets', inspected: 'yes' })} value={fmtPct(tot.uniqueInspected, tot.assets)} label={`${name}: ${t('zone.wards.coverage')}`} size="sm" />
                  </td>
                  <td className="py-2.5 pr-3 text-right">
                    <StatLink to={recordsLink({ ward: ward.id, status: ['pending_review'] })} value={fmtInt(tot.status.pending_review)} label={`${name}: ${t('zone.wards.pending')}`} size="sm" />
                  </td>
                  <td className="py-2.5 pr-3 text-right">
                    <StatLink to={recordsLink({ ward: ward.id, status: ['not_cleaned', 'action_required', 'escalated'] })} value={fmtInt(needsAction(tot))} label={`${name}: ${t('zone.wards.needsAction')}`} size="sm" />
                  </td>
                  <td className="py-2.5 text-right font-semibold text-navy tabular">{fmtPct(att.present, att.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ShowAll all={all} total={list.length} onToggle={() => setAll((v) => !v)} />
    </Card>
  );
}
