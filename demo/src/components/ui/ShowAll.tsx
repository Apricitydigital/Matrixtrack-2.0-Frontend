import { useTranslation } from 'react-i18next';

/** Lists show at most this many rows until the officer asks for the rest. */
export const TOP = 5;

/** "See all n" / "Show top 5" toggle under a capped list. Renders nothing when the list is short. */
export function ShowAll({ all, total, onToggle }: { all: boolean; total: number; onToggle: () => void }) {
  const { t } = useTranslation();
  if (total <= TOP) return null;
  return (
    <button type="button" onClick={onToggle} aria-expanded={all} className="tap mt-2 rounded-md px-2 py-1 text-sm font-semibold text-fixed hover:underline">
      {all ? t('common.showTop', { n: TOP }) : t('common.seeAll', { n: total })}
    </button>
  );
}
