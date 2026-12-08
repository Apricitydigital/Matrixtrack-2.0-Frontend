import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { wards, zones } from '../../data';
import { SUBMITTED, type RecordFilter } from '../../lib/records';
import { MODULE_IDS, REPORT_STATUSES } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

interface Props {
  filter: RecordFilter;
  /** Set or clear URL parameters (null clears). */
  onChange: (updates: Record<string, string | null>) => void;
  onClear: () => void;
}

const selectCls =
  'w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-navy focus-visible:outline-navy';

export function RecordFilters({ filter, onChange, onClear }: Props) {
  const { t } = useTranslation();
  const statusValue =
    !filter.status
      ? ''
      : filter.status.length === 1
        ? filter.status[0]
        : filter.status.length === SUBMITTED.length && SUBMITTED.every((s) => filter.status!.includes(s))
          ? 'received'
          : 'multi';

  // Extra filters that have no dropdown are shown as removable chips.
  const chips: { key: string; label: string }[] = [];
  if (filter.ai) chips.push({ key: 'ai', label: t('records.aiFilter', { v: t(`ai.${filter.ai}`) }) });
  if (filter.si) chips.push({ key: 'si', label: t('records.siReviewed') });
  if (filter.inspected)
    chips.push({ key: 'inspected', label: t(filter.inspected === 'yes' ? 'records.inspectedYes' : 'records.inspectedNo') });
  if (filter.stage) chips.push({ key: 'stage', label: filter.stage.map((s) => t(`records.stages.${s}`)).join(', ') });
  if (statusValue === 'multi')
    chips.push({ key: 'status', label: filter.status!.map((s) => t(`status.${s}`)).join(', ') });

  const wardOptions = wards.filter((w) => !filter.zone || w.zoneId === filter.zone);

  return (
    <div className="rounded-card border border-line bg-card p-4">
      <h2 className="sr-only">{t('records.filters')}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="block text-xs font-medium text-muted">
          {t('records.zone')}
          <select
            className={`mt-1 ${selectCls}`}
            value={filter.zone ?? ''}
            onChange={(e) => onChange({ zone: e.target.value || null, ward: null })}
          >
            <option value="">{t('records.allZones')}</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {zoneLabel(z.n, t)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-muted">
          {t('records.ward')}
          <select
            className={`mt-1 ${selectCls}`}
            value={filter.ward ?? ''}
            onChange={(e) => onChange({ ward: e.target.value || null })}
          >
            <option value="">{t('records.allWards')}</option>
            {wardOptions.map((w) => (
              <option key={w.id} value={w.id}>
                {wardLabel(w.n, t)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-muted">
          {t('records.module')}
          <select
            className={`mt-1 ${selectCls}`}
            value={filter.module ?? ''}
            onChange={(e) => onChange({ module: e.target.value || null })}
          >
            <option value="">{t('records.allModules')}</option>
            {MODULE_IDS.map((m) => (
              <option key={m} value={m}>
                {t(`modules.${m}`)}
              </option>
            ))}
          </select>
        </label>
        {filter.view === 'inspections' && (
          <label className="block text-xs font-medium text-muted">
            {t('records.status')}
            <select
              className={`mt-1 ${selectCls}`}
              value={statusValue === 'multi' ? '' : statusValue}
              onChange={(e) => {
                const v = e.target.value;
                onChange({ status: v === 'received' ? SUBMITTED.join(',') : v || null });
              }}
            >
              <option value="">{t('records.allStatuses')}</option>
              <option value="received">{t('records.received')}</option>
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => onChange({ [c.key]: null })}
            className="tap inline-flex items-center gap-1 rounded-full border border-teal-ink/40 bg-teal-wash px-3 py-1 text-xs font-semibold text-teal-ink hover:bg-white"
          >
            {c.label}
            <X aria-hidden="true" className="size-3.5" />
            <span className="sr-only">({t('records.clear')})</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onClear}
          className="tap ml-auto rounded-md text-xs font-semibold text-teal-ink underline underline-offset-4"
        >
          {t('records.clear')}
        </button>
      </div>
    </div>
  );
}
