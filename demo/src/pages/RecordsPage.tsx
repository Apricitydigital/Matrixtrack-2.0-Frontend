import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { city, loadActions, loadAssets, loadInspections } from '../data';
import { fmtInt } from '../lib/format';
import { filterActions, filterAssets, filterInspections, parseFilter } from '../lib/records';
import { useAsync } from '../lib/useAsync';
import { RecordFilters } from '../features/records/RecordFilters';
import { ActionRows, AssetRows, InspectionRows } from '../features/records/RecordLists';
import type { Action, Asset, Inspection } from '../types';

const PAGE = 40;
const newestFirst = (a: Inspection, b: Inspection) => a.at.d - b.at.d || b.at.m - a.at.m;

const loadAll = async () => {
  const [inspections, assets, actions] = await Promise.all([loadInspections(), loadAssets(), loadActions()]);
  return { inspections, assets: [...assets.values()], actions };
};

export default function RecordsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = useMemo(() => parseFilter(params), [params]);
  const data = useAsync(useCallback(loadAll, []));
  const [shown, setShown] = useState(PAGE);

  const result = useMemo(() => {
    if (!data) return null;
    if (filter.view === 'assets') {
      const latest = new Map<string, Inspection>();
      for (const i of [...data.inspections].sort(newestFirst)) {
        if (!latest.has(i.assetId)) latest.set(i.assetId, i);
      }
      const rows: Asset[] = filterAssets(data.assets, data.inspections, filter);
      return { kind: 'assets' as const, rows, latest };
    }
    if (filter.view === 'actions') {
      const rows: Action[] = filterActions(data.actions, filter);
      return { kind: 'actions' as const, rows };
    }
    const rows = filterInspections(data.inspections, filter).sort(newestFirst);
    return { kind: 'inspections' as const, rows };
  }, [data, filter]);

  const update = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setShown(PAGE);
    setParams(next, { replace: true });
  };
  const clear = () => {
    setShown(PAGE);
    setParams(filter.view === 'inspections' ? {} : { view: filter.view }, { replace: true });
  };

  const total = result?.rows.length ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/commissioner'))}
        className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-teal-ink hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('common.back')}
      </button>

      <header>
        <h1 className="text-2xl font-bold sm:text-3xl">{t('records.title')}</h1>
        <p className="mt-1 text-sm">{t('records.subtitle', { days: city.windowDays })}</p>
      </header>

      <RecordFilters filter={filter} onChange={update} onClear={clear} />

      <div aria-live="polite">
        {!result ? (
          <p className="py-8 text-center text-muted">{t('records.loading')}</p>
        ) : (
          <>
            <h2 className="mb-3 text-lg font-bold">{t(`records.count.${filter.view}`, { n: fmtInt(total) })}</h2>
            {total === 0 && <p className="rounded-card border border-line bg-card p-6 text-center">{t('records.empty')}</p>}
            {result.kind === 'inspections' && <InspectionRows rows={result.rows.slice(0, shown)} />}
            {result.kind === 'assets' && <AssetRows rows={result.rows.slice(0, shown)} lastSeen={result.latest} />}
            {result.kind === 'actions' && <ActionRows rows={result.rows.slice(0, shown)} />}
          </>
        )}
      </div>

      {result && total > shown && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="rounded-full border border-navy px-4 py-2 text-sm font-semibold text-navy hover:bg-hero"
          >
            {t('records.showMore', { n: Math.min(PAGE, total - shown) })}
          </button>
          <span className="text-xs text-muted">
            {t('records.showing', { shown: fmtInt(shown), total: fmtInt(total) })}
          </span>
        </div>
      )}
    </div>
  );
}
