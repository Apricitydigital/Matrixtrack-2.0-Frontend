import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import { LANG_STORAGE_KEY } from '../config';

export type Lang = 'en' | 'hi';

function readStoredLang(): Lang {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

/** Hindi strings are a separate chunk, fetched only when Hindi is chosen. */
async function ensureHindi() {
  if (i18n.hasResourceBundle('hi', 'translation')) return;
  const hi = (await import('./hi.json')).default;
  i18n.addResourceBundle('hi', 'translation', hi);
}

export async function setLang(lang: Lang) {
  if (lang === 'hi') await ensureHindi();
  await i18n.changeLanguage(lang);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Storage blocked (private mode): language still switches for this visit.
  }
}

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

/** Resolves once the stored language is ready, so the first paint is in the right language. */
export const i18nReady: Promise<unknown> = (async () => {
  const lang = readStoredLang();
  await i18n.use(initReactI18next).init({
    resources: { en: { translation: en } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
  if (lang === 'hi') await setLang('hi');
  document.documentElement.lang = i18n.language;
})();

export default i18n;
