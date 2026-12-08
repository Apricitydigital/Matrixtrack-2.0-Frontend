import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { beatById } from '../../data';
import { fmtInt, fmtPct, pct } from '../../lib/format';
import { personLabel } from '../../lib/people';
import { ragForClean } from '../../lib/rag';
import { Card } from '../../components/ui/Card';
import { RagBadge } from '../../components/ui/RagBadge';
import { ShowAll, TOP } from '../../components/ui/ShowAll';
import type { Asset, Inspection, Ward } from '../../types';
import { Route } from 'lucide-react';

/** Per-beat summary for a ward, computed from the ward's records. */
export function BeatTable({ ward, assets, inspections }: { ward: Ward; assets: Asset[]; inspections: Inspection[] }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const rows = (all ? ward.beatIds : ward.beatIds.slice(0, TOP)).map((id) => {
    const beat = beatById.get(id)!;
    const recs = inspections.filter((i) => i.beatId === id);
    const reviewed = recs.filter((i) => i.si);
    const cleaned = recs.filter((i) => i.status === 'cleaned').length;
    return {
      beat,
      assets: assets.filter((a) => a.beatId === id).length,
      reports: recs.length,
      reviewed: reviewed.length,
      cleaned,
      pending: recs.filter((i) => i.status === 'pending_review').length,
    };
  });
  const cols = ['beat', 'daroga', 'assets', 'reports', 'clean', 'pending'] as const;

  return (
    <Card icon={Route} id="beats" title={t('ward.beats.title')}>
      <div className="scroll-hint overflow-x-auto">
        <table className="data-table w-full min-w-[30rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
              {cols.map((c) => (
                <th key={c} scope="col" className={`py-2 pr-3 font-semibold ${c === 'beat' || c === 'daroga' ? '' : 'text-right'}`}>
                  {t(`ward.beats.${c}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.beat.id} className="border-b border-line last:border-0">
                <th scope="row" className="py-2.5 pr-3 text-left font-semibold whitespace-nowrap text-navy">
                  {t('places.beat', { n: r.beat.n })}
                </th>
                <td className="py-2.5 pr-3 whitespace-nowrap">{personLabel(r.beat.darogaId, t)}</td>
                <td className="py-2.5 pr-3 text-right tabular">{fmtInt(r.assets)}</td>
                <td className="py-2.5 pr-3 text-right tabular">{fmtInt(r.reports)}</td>
                <td className="py-2.5 pr-3 text-right">
                  <span className="inline-flex items-center gap-2">
                    <span className="font-semibold text-navy tabular">{fmtPct(r.cleaned, r.reviewed)}</span>
                    {r.reviewed > 0 && <RagBadge rag={ragForClean(pct(r.cleaned, r.reviewed))} />}
                  </span>
                </td>
                <td className="py-2.5 text-right tabular">{fmtInt(r.pending)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowAll all={all} total={ward.beatIds.length} onToggle={() => setAll((v) => !v)} />
    </Card>
  );
}
