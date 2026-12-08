import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppHeader } from './AppHeader';
import { Footer } from './Footer';
import { CityBar } from '../../features/city/CityBar';

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('app.skipToContent')}
      </a>
      <AppHeader />
      <CityBar />
      {/* Keyed by route so each new page fades up once. */}
      <main id="main" key={pathname} className="flex-1 animate-fade-up">
        <Outlet />
      </main>
      <Footer />
      {/* Tiled diagonal watermark; clicks pass through. Hidden text for screen readers is skipped on purpose. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden print:hidden">
        <div className="-m-[50%] flex h-[200%] w-[200%] -rotate-[25deg] flex-wrap content-around justify-around">
          {Array.from({ length: 60 }, (_, i) => (
            <span key={i} className="px-6 py-10 text-lg font-semibold whitespace-nowrap text-navy/[0.07] select-none">
              {t('app.watermark')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
