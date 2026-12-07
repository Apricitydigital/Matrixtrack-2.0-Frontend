import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isRealCity } from '../../lib/city';

/** Small "Illustrative data" badge shown on every screen (golden rule 1). */
export function DemoBadge() {
  const { t } = useTranslation();
  const hint = t(isRealCity ? 'app.demoBadgeHintReal' : 'app.demoBadgeHint');
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-amber/60 bg-amber-wash px-2 py-1 whitespace-nowrap sm:px-2.5 text-xs font-semibold text-amber-ink"
      title={hint}
    >
      <Info aria-hidden="true" className="hidden size-3.5 sm:block" />
      {t('app.demoBadge')}
      <span className="sr-only">. {hint}</span>
    </span>
  );
}
