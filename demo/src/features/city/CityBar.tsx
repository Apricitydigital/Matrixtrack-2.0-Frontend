import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cityLabel, hasRealZones, isRealCity } from '../../lib/city';
import { CityChooser } from './CityChooser';

/** Slim bar under the header when a real city is loaded: the disclaimer plus "Change city" (same chooser as the header). */
export function CityBar() {
  const { t } = useTranslation();
  const path = useLocation().pathname.replace(/\/+$/, '') || '/';
  if (!isRealCity || path === '/home') return null;
  const city = cityLabel(t);
  return (
    <div className="border-b border-line bg-hero">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2 text-xs text-navy sm:px-6">
        <p role="note" className="min-w-0 flex-1 basis-64">
          {t('city.notice', { city })} {!hasRealZones() && t('city.zonesIllustrative')}
        </p>
        <CityChooser className="tap ml-auto min-h-6 rounded font-semibold text-teal-ink underline">{t('city.change')}</CityChooser>
      </div>
    </div>
  );
}
