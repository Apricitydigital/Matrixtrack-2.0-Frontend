import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { wards, zones } from '../../data';
import { needsAction, totalsFor, zoneScoreAverage } from '../../lib/metrics';
import { Card } from '../../components/ui/Card';
import { ShowAll, TOP } from '../../components/ui/ShowAll';
import { FollowUpTable, type FollowUpCol, type FollowUpRow } from './FollowUpTable';
import type { ModuleId } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

type Variant = 'commissioner' | 'ulb';

// Few plain columns: the Commissioner sees results, the ULB officer sees work still to do.
const ULB_COLS: FollowUpCol[] = ['progress', 'needed', 'pending', 'notCleaned', 'open'];
const ZONE_COLS: Record<Variant, FollowUpCol[]> = {
  commissioner: ['zoneScore', 'progress', 'coverage', 'cleaned', 'notCleaned', 'pending'],
  ulb: ULB_COLS,
};
const WARD_COLS: Record<Variant, FollowUpCol[]> = {
  commissioner: ['wardScore', 'progress', 'coverage', 'cleaned', 'notCleaned', 'pending'],
  ulb: ULB_COLS,
};

export function ZoneFollowUp({ variant = 'ulb', module }: { variant?: Variant; module?: ModuleId }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  const list = variant === 'commissioner' ? [...zones].sort((a, b) => zoneScoreAverage(b.id) - zoneScoreAverage(a.id)) : zones;
  const rows: FollowUpRow[] = (all ? list : list.slice(0, TOP)).map((z) => ({ key: z.id, label: zoneLabel(z.n, t), to: `/commissioner/zone/${z.id}`, scope: { zoneId: z.id, module } }));
  return (
    <Card
      id="zone-follow-up"
      eyebrow={t(`ulb.zoneTable.eyebrow_${variant}`)}
      title={t('ulb.zoneTable.title')}
      description={variant === 'commissioner' ? t('ulb.zoneTable.body') : undefined}
    >
      <FollowUpTable rows={rows} caption={t('ulb.zoneTable.title')} cols={ZONE_COLS[variant]} areaHead={variant === 'commissioner' ? 'zone' : 'area'} />
      <ShowAll all={all} total={list.length} onToggle={() => setAll((v) => !v)} />
    </Card>
  );
}

const PAGE_SIZES = [TOP, 10, 20];

export function WardFollowUp({ variant = 'ulb', module }: { variant?: Variant; module?: ModuleId }) {
  const { t } = useTranslation();
  const [zone, setZone] = useState('');
  const [size, setSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(0);
  // Commissioner: ranked by ward score, as on the real page. ULB: most open follow-up first.
  const list = wards
    .filter((w) => !zone || w.zoneId === zone)
    .map((w) => {
      const tot = totalsFor({ wardId: w.id, module });
      return { w, key: variant === 'commissioner' ? w.score : needsAction(tot) + tot.status.pending_review / 100 };
    })
    .sort((a, b) => b.key - a.key);
  const pages = Math.max(1, Math.ceil(list.length / size));
  const at = Math.min(page, pages - 1);
  const rows: FollowUpRow[] = list.slice(at * size, at * size + size).map(({ w }) => ({
    key: w.id,
    label: wardLabel(w.n, t),
    to: `/commissioner/ward/${w.id}`,
    scope: { wardId: w.id, module },
  }));
  const pager = 'grid size-11 sm:size-8 place-items-center rounded-md border border-line text-xs font-semibold tabular';

  return (
    <Card
      id="ward-follow-up"
      eyebrow={t('ulb.wardTable.eyebrow')}
      title={t('ulb.wardTable.title')}
      description={variant === 'commissioner' ? t('ulb.wardTable.body') : undefined}
      aside={
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          {t('ulb.wardTable.zone')}
          <select value={zone} onChange={(e) => { setZone(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-line bg-card px-2 py-1.5 text-sm text-navy sm:min-h-0">
            <option value="">{t('ulb.wardTable.allZones')}</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{zoneLabel(z.n, t)}</option>
            ))}
          </select>
        </label>
      }
    >
      <FollowUpTable rows={rows} caption={t('ulb.wardTable.title')} cols={WARD_COLS[variant]} areaHead={variant === 'commissioner' ? 'ward' : 'area'} />
      <nav aria-label={t('ulb.wardTable.pages')} className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span className="tabular">{t('ulb.wardTable.range', { from: at * size + 1, to: Math.min(list.length, at * size + size), n: list.length })}</span>
        <span className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5">
            {t('ulb.wardTable.perPage')}
            <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }} className="rounded-md border border-line bg-card px-1.5 py-1 text-navy">
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <button type="button" aria-label={t('ulb.wardTable.prev')} disabled={at === 0} onClick={() => setPage(at - 1)} className={`${pager} text-navy disabled:opacity-40`}>
            <ChevronLeft aria-hidden="true" className="size-3.5" />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} type="button" aria-current={i === at ? 'page' : undefined} onClick={() => setPage(i)} className={`${pager} ${i === at ? 'border-navy bg-navy text-white' : 'text-navy hover:bg-hero'}`}>
              {i + 1}
            </button>
          ))}
          <button type="button" aria-label={t('ulb.wardTable.next')} disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className={`${pager} text-navy disabled:opacity-40`}>
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      </nav>
    </Card>
  );
}
