import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { city, wards, zones } from '../../data';
import { fmtDay } from '../../lib/format';
import { MODULE_IDS, type ModuleId } from '../../types';
import { wardLabel, zoneLabel } from '../../lib/city';

const field = 'mt-1 h-10 w-full rounded-lg border border-line bg-card px-3 text-sm text-navy';

/**
 * Real filter bar. Zone and ward open that place's page; the module filter applies to this page.
 * shortcut: the date range is fixed to the demo window; make it a picker if the demo data grows.
 */
export function FilterBar({ module, onModule }: { module: ModuleId | ''; onModule: (m: ModuleId | '') => void }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const days = city.windowDays;
  return (
    <section aria-label={t('filters.label')} className="rounded-card border border-line bg-card p-4 shadow-card sm:px-5">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-[auto_1fr_1fr_1fr_1.3fr_auto]">
        <MapPin aria-hidden="true" className="mb-3 hidden size-4 text-steel md:block" />
        <label className="text-xs font-medium text-ink">
          {t('filters.zones')}
          <select className={field} value="" onChange={(e) => e.target.value && navigate(`/commissioner/zone/${e.target.value}`)}>
            <option value="">{t('filters.allZones', { n: zones.length })}</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{zoneLabel(z.n, t)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-ink">
          {t('filters.wards')}
          <select className={field} value="" onChange={(e) => e.target.value && navigate(`/commissioner/ward/${e.target.value}`)}>
            <option value="">{t('filters.allWards', { n: wards.length })}</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>{wardLabel(w.n, t)}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-ink">
          {t('filters.modules')}
          <select className={field} value={module} onChange={(e) => onModule(e.target.value as ModuleId | '')}>
            <option value="">{t('cleanliness.allModules')}</option>
            {MODULE_IDS.map((m) => (
              <option key={m} value={m}>{t(`modules.${m}`)}</option>
            ))}
          </select>
        </label>
        <div className="text-xs font-medium text-ink sm:col-span-2 md:col-span-1">
          {t('filters.date')}
          <p className={`${field} flex items-center tabular`}>
            {fmtDay(days, i18n.language)} – {fmtDay(1, i18n.language)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onModule('')}
          disabled={!module}
          className="h-11 rounded-lg border border-line bg-card px-3 text-sm font-semibold text-navy hover:bg-hero disabled:cursor-not-allowed disabled:bg-page disabled:text-ink sm:col-span-2 md:col-span-1"
        >
          {t('filters.clear')}
        </button>
      </div>
    </section>
  );
}
