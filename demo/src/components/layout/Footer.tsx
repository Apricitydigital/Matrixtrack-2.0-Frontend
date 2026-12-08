import { useTranslation } from 'react-i18next';
import { cityLabel, isRealCity } from '../../lib/city';

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="mt-12 border-t border-line bg-card">
      <div className="mx-auto max-w-7xl space-y-2 px-4 py-6 text-xs text-muted sm:px-6">
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <span className="font-semibold text-navy">{t('footer.poweredBy')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('footer.company')}</span>
        </p>
        <p className="max-w-3xl">{isRealCity ? t('footer.disclaimerReal', { city: cityLabel(t) }) : t('footer.disclaimer')}</p>
      </div>
    </footer>
  );
}
