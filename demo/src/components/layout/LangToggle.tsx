import { useTranslation } from 'react-i18next';
import { setLang } from '../../i18n';

/** EN / हिं switch. Shows the language you will switch to. */
export function LangToggle() {
  const { t, i18n } = useTranslation();
  const next = i18n.language === 'hi' ? 'en' : 'hi';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={t('lang.switchToLabel')}
      lang={next}
      className="tap inline-flex h-9 min-w-11 items-center justify-center rounded-full border border-line bg-card px-3 text-sm font-semibold text-navy hover:bg-hero"
    >
      {t('lang.switchTo')}
    </button>
  );
}
