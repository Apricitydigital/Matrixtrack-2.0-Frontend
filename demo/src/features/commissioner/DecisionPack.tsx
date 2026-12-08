import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { summary, wards, zones } from '../../data';
import { SHOW_PLANNED } from '../../config';
import { fmtInt, fmtPct, pct } from '../../lib/format';
import { cleanRate, sumRows, totalsFor, openActions } from '../../lib/metrics';
import { ragForAttendance, ragForClean, ragForPct, ragForScore } from '../../lib/rag';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { wardLabel, zoneLabel } from '../../lib/city';
import { useDemoStore } from '../../state/DemoStore';
import { Card } from '../../components/ui/Card';
import { RagBadge } from '../../components/ui/RagBadge';
import type { Rag } from '../../types';

interface Row {
  key: string;
  to: string;
  title: string;
  detail: string;
  rag?: Rag;
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="-my-2 divide-y divide-line">
      {rows.map((r) => (
        <li key={r.key}>
          <Link to={r.to} className="flex items-center gap-3 rounded-md py-3 hover:bg-hero">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-navy">{r.title}</span>
              <span className="block text-sm text-ink tabular">{r.detail}</span>
            </span>
            {r.rag && <RagBadge rag={r.rag} />}
            <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const worst = <T,>(list: T[], by: (x: T) => number, n = 3) => [...list].sort((a, b) => by(a) - by(b)).slice(0, n);

/**
 * AI-suggested Decision Pack: what the Commissioner can decide today, in one scroll.
 * Everything is worked out from the same demo figures as the rest of the page and links to its records.
 * It only suggests: official counts are never changed by it.
 */
export function DecisionPack() {
  const { t } = useTranslation();
  useDemoStore(); // re-render after demo changes on the ULB page
  const all = totalsFor();
  const zoneRows = zones.map((z) => {
    const tot = totalsFor({ zoneId: z.id });
    const att = summary.attendance.filter((a) => a.zoneId === z.id).reduce((s, a) => ({ p: s.p + a.present, n: s.n + a.total }), { p: 0, n: 0 });
    return { z, tot, name: zoneLabel(z.n, t), rate: cleanRate(tot), att: pct(att.p, att.n) };
  });
  const wardRows = worst(wards, (w) => w.score);
  const lowZone = worst(zoneRows, (r) => r.rate, 1)[0];
  const lowAtt = worst(zoneRows, (r) => r.att, 1)[0];
  const lowWard = wardRows[0];
  const open = openActions(all);

  // "Decide today": biggest piles first, each one tap from its records. shortcut: ranked by places affected, not a model.
  const decisions = [
    lowZone && { key: 'zone', impact: lowZone.tot.status.not_cleaned + openActions(lowZone.tot), to: `/commissioner/zone/${lowZone.z.id}`, p: { zone: lowZone.name, pct: Math.round(lowZone.rate) } },
    { key: 'cases', impact: open, to: recordsLink({ status: ['action_required', 'escalated'] }), p: { n: fmtInt(open), esc: fmtInt(all.status.escalated) } },
    lowWard && { key: 'ward', impact: totalsFor({ wardId: lowWard.id }).status.not_cleaned, to: `/commissioner/ward/${lowWard.id}`, p: { ward: wardLabel(lowWard.n, t), score: Math.round(lowWard.score) } },
    { key: 'review', impact: all.status.pending_review, to: recordsLink({ status: ['pending_review'] }), p: { n: fmtInt(all.status.pending_review) } },
    lowAtt && { key: 'crew', impact: Math.round(100 - lowAtt.att), to: `/commissioner/zone/${lowAtt.z.id}`, p: { zone: lowAtt.name, pct: Math.round(lowAtt.att) } },
  ]
    .filter((d): d is NonNullable<typeof d> => !!d)
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 3);

  const zoneList: Row[] = worst(zoneRows, (r) => r.rate).map((r) => ({
    key: r.z.id, to: `/commissioner/zone/${r.z.id}`, title: r.name, rag: ragForClean(r.rate),
    detail: t('pack.zoneLine', { pct: Math.round(r.rate), open: fmtInt(openActions(r.tot)) }),
  }));
  const wardList: Row[] = wardRows.map((w) => ({
    key: w.id, to: `/commissioner/ward/${w.id}`, title: wardLabel(w.n, t), rag: ragForScore(w.score),
    detail: t('pack.wardLine', { score: Math.round(w.score) }),
  }));
  const officerList: Row[] = [
    { key: 'daroga', to: recordsLink({ status: SUBMITTED }), rag: ragForPct(pct(all.received, all.target)), detail: t('pack.darogaLine', { n: fmtInt(Math.max(0, all.target - all.received)), pct: fmtPct(all.received, all.target) }) },
    { key: 'si', to: recordsLink({ status: ['pending_review'] }), rag: ragForPct(pct(all.siReviewed, all.received)), detail: t('pack.siLine', { n: fmtInt(all.status.pending_review), pct: fmtPct(all.siReviewed, all.received) }) },
    { key: 'iec', to: recordsLink({ view: 'actions', stage: ['action_required', 'escalated'] }), rag: ragForPct(pct(all.actionsTaken, all.actionsRaised)), detail: t('pack.iecLine', { n: fmtInt(open), pct: fmtPct(all.actionsTaken, all.actionsRaised) }) },
  ].map((r) => ({ ...r, title: t(`commissioner.users.role_${r.key}`) }));
  const attList: Row[] = worst(zoneRows, (r) => r.att).map((r) => ({
    key: r.z.id, to: `/commissioner/zone/${r.z.id}`, title: r.name, rag: ragForAttendance(r.att),
    detail: t('pack.attLine', { pct: Math.round(r.att) }),
  }));

  // Demo contractors: zones shared out in turn. The real product has no contractor data, so this stays behind SHOW_PLANNED.
  const contractorList: Row[] = SHOW_PLANNED
    ? ['A', 'B', 'C'].map((c, i) => {
        const mine = zoneRows.filter((_, zi) => zi % 3 === i);
        const ids = mine.map((m) => m.z.id);
        const tot = sumRows(summary.wardModules.filter((r) => ids.includes(r.zoneId)));
        const rate = cleanRate(tot);
        return {
          key: c, to: `/commissioner/zone/${ids[0]}`, title: t('pack.contractor', { c }), rag: ragForClean(rate),
          detail: t('pack.contractorLine', { zones: mine.map((m) => m.name).join(', '), pct: Math.round(rate), open: fmtInt(openActions(tot)) }),
        };
      })
    : [];

  const sections: { id: string; rows: Row[] }[] = [
    { id: 'zones', rows: zoneList },
    { id: 'wards', rows: wardList },
    { id: 'officers', rows: officerList },
    { id: 'attendance', rows: attList },
    { id: 'contractors', rows: contractorList },
  ].filter((s) => s.rows.length);

  return (
    <Card id="decision-pack" icon={Sparkles} eyebrow={t('pack.eyebrow')} title={t('pack.title')} description={t('pack.sub')}>
      <ol className="space-y-3">
        {decisions.map((d, i) => (
          <li key={d.key}>
            <Link to={d.to} className="flex items-center gap-3 rounded-xl border border-line bg-hero p-4 text-base font-semibold text-navy hover:border-teal sm:text-lg">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-navy text-sm text-white">{i + 1}</span>
              <span className="flex-1">{t(`pack.decide.${d.key}`, d.p)}</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-5 grid gap-4 sm:gap-5 lg:grid-cols-2">
        {sections.map((s) => (
          <div key={s.id} className="rounded-card border border-line p-4">
            <h3 className="text-eyebrow mb-1">{t(`pack.${s.id}`)}</h3>
            <Rows rows={s.rows} />
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">{t('pack.note')}</p>
    </Card>
  );
}
