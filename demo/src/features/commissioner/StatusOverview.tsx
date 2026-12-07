import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, ClipboardCheck, Sparkles } from 'lucide-react';
import { city } from '../../data';
import { fmtInt, fmtPct, pct } from '../../lib/format';
import { totalsFor, type Scope } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { Card } from '../../components/ui/Card';
import { Donut } from '../../components/ui/MiniViz';
import { StatLink } from '../../components/ui/StatLink';

interface Item {
  key: string;
  n: number;
  of: number;
  fill: string;
  to: string;
}

function StatusRow({ label, n, of, fill, to }: Omit<Item, 'key'> & { label: string }) {
  return (
    <li>
      <Link to={to} className="block rounded-md py-2 hover:bg-hero">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${fill}`} />
          <span className="min-w-0 flex-1 text-xs text-navy">{label}</span>
          <span className="font-bold text-navy tabular">{fmtInt(n)}</span>
          <span className="w-11 text-right text-xs text-muted tabular">{fmtPct(n, of)}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-navy" />
        </span>
        <span aria-hidden="true" className="mt-1.5 block h-1 rounded-full bg-track">
          <span className={`bar-x block h-full rounded-full ${fill}`} style={{ width: `${Math.min(100, pct(n, of))}%` }} />
        </span>
      </Link>
    </li>
  );
}

function Panel({ edge, icon, title, sub, bar, rows, foot }: { edge: string; icon?: ReactNode; title: string; sub: string; bar: ReactNode; rows: [string, number, string][]; foot: string }) {
  return (
    <div className={`rounded-xl border border-t-[3px] border-line p-4 sm:p-5 ${edge}`}>
      <p className="flex items-center gap-1.5 text-sm font-bold text-navy">
        {icon}
        {title}
      </p>
      <p className="mt-1 text-xs text-steel">{sub}</p>
      <div className="mt-3">{bar}</div>
      <ul className="mt-2 divide-y divide-dashed divide-line">
        {rows.map(([label, n, to]) => (
          <li key={label}>
            <Link to={to} className="flex items-baseline justify-between gap-3 py-2.5 text-xs text-steel hover:text-navy">
              {label}
              <span className="text-lg font-bold text-navy tabular">{fmtInt(n)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">{foot}</p>
    </div>
  );
}

/** Real "Inspection status": donut, six status rows, then SI review progress and AI suggestions. Reused on zone and ward pages. */
export function StatusOverview({ scope = {} }: { scope?: Scope }) {
  const { t } = useTranslation();
  const tot = totalsFor(scope);
  const all = tot.received;
  const place = { zone: scope.zoneId, ward: scope.wardId, module: scope.module };
  const link = (s: Parameters<typeof recordsLink>[0]['status']) => recordsLink({ ...place, status: s });
  const raised = tot.actionsRaised;
  const items: Item[] = [
    { key: 'cleaned', n: tot.status.cleaned, of: all, fill: 'bg-good', to: link(['cleaned']) },
    { key: 'not_cleaned', n: tot.status.not_cleaned, of: all, fill: 'bg-act', to: link(['not_cleaned']) },
    { key: 'pending_review', n: tot.status.pending_review, of: all, fill: 'bg-watch', to: link(['pending_review']) },
    { key: 'ulbRequired', n: raised, of: raised, fill: 'bg-act', to: recordsLink({ ...place, view: 'actions' }) },
    { key: 'iecPending', n: raised - tot.actionsTaken, of: raised, fill: 'bg-watch', to: recordsLink({ ...place, view: 'actions', stage: ['action_required', 'evidence_submitted', 'escalated'] }) },
    { key: 'iecTaken', n: tot.actionsTaken, of: raised, fill: 'bg-good', to: recordsLink({ ...place, view: 'actions', stage: ['action_taken'] }) },
  ];
  const sample = tot.siSampleTarget;
  const ai = tot.aiPending;
  const pending = tot.status.pending_review;
  const pendingLink = (v: 'clean' | 'not_cleaned' | 'awaiting' | 'unable_to_assess') => recordsLink({ ...place, status: ['pending_review'], ai: v });

  return (
    <Card
      id="status"
      icon={ClipboardCheck}
      eyebrow={t('commissioner.status.eyebrow')}
      title={t('commissioner.status.title')}
      description={t('commissioner.status.body')}
      aside={<span className="text-xs text-ink">{t('commissioner.status.total', { n: fmtInt(all) })}</span>}
    >
      <div className="flex flex-col items-center gap-6 md:flex-row">
        <Donut
          parts={[
            { value: tot.status.cleaned + tot.status.action_taken, fill: 'var(--color-good)' },
            { value: pending, fill: 'var(--color-watch)' },
            { value: tot.status.not_cleaned + tot.status.action_required + tot.status.escalated, fill: 'var(--color-act)' },
          ]}
          className="size-40"
        >
          <StatLink to={link(SUBMITTED)} value={fmtInt(all)} label={t('commissioner.status.centre')} size="md" />
          <span className="text-xs text-muted">{t('commissioner.status.centre')}</span>
        </Donut>
        <ul className="grid w-full grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ key, ...rest }) => (
            <StatusRow key={key} label={t(`commissioner.status.rows.${key}`)} {...rest} />
          ))}
        </ul>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel
          edge="border-t-fixed"
          title={t('commissioner.si.progress')}
          sub={t('commissioner.si.default', { pct: city.rules.siSamplePct })}
          bar={
            <span aria-hidden="true" className="block h-2 rounded-full bg-track">
              <span className="bar-x block h-full rounded-full bg-fixed" style={{ width: `${Math.min(100, pct(tot.siReviewed, sample))}%` }} />
            </span>
          }
          rows={[
            [t('commissioner.si.received'), all, link(SUBMITTED)],
            [t('commissioner.si.sample', { pct: city.rules.siSamplePct }), sample, link(SUBMITTED)],
            [t('commissioner.si.decided'), tot.siReviewed, recordsLink({ ...place, si: 'reviewed' })],
          ]}
          foot={t('commissioner.si.foot', { pct: Math.min(100, Math.round(pct(tot.siReviewed, sample))) })}
        />
        <Panel
          edge="border-t-[#8b6fd6]"
          icon={<Sparkles aria-hidden="true" className="size-4 text-ai" />}
          title={t('commissioner.ai.panel')}
          sub={t('commissioner.ai.panelSub')}
          bar={
            <span aria-hidden="true" className="bar-x flex h-2 overflow-hidden rounded-full bg-track">
              <span className="bg-good" style={{ width: `${pct(ai.clean, pending)}%` }} />
              <span className="bg-act" style={{ width: `${pct(ai.not_cleaned, pending)}%` }} />
              <span className="bg-watch" style={{ width: `${pct(ai.awaiting, pending)}%` }} />
            </span>
          }
          rows={[
            [t('commissioner.ai.rowClean'), ai.clean, pendingLink('clean')],
            [t('commissioner.ai.rowNot'), ai.not_cleaned, pendingLink('not_cleaned')],
            [t('commissioner.ai.rowUnclear'), ai.unable_to_assess, pendingLink('unable_to_assess')],
            [t('commissioner.ai.rowAwaiting'), ai.awaiting, pendingLink('awaiting')],
          ]}
          foot={t('commissioner.ai.foot', { pct: Math.round(pct(pending - ai.awaiting, pending)) })}
        />
      </div>
    </Card>
  );
}
