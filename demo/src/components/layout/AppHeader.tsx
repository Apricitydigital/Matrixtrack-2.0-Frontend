import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, LogOut, MapPin, PlayCircle } from 'lucide-react';
import { CityChooser } from '../../features/city/CityChooser';
import { useTour } from '../../features/tour/Tour';
import { DemoBadge } from './DemoBadge';
import { LangToggle } from './LangToggle';
import { LogoMark } from './Logo';
import { cityLabel } from '../../lib/city';
import { logout, useAuth } from '../../lib/auth';
import { canOpen } from '../../lib/access';

const NAV = [
  { to: '/commissioner', key: 'commissioner' },
  { to: '/ulb', key: 'ulb' },
  { to: '/attendance', key: 'attendance' },
  { to: '/plants', key: 'plants' },
  { to: '/book', key: 'book' },
] as const;

export function AppHeader() {
  const { t } = useTranslation();
  const { start, active } = useTour();
  const { user } = useAuth();
  // Logged out (on /book) the tabs lead to the login page; logged in, only the role's pages show.
  const nav = NAV.filter(({ to }) => !user || canOpen(user.role, to, ''));
  const { pathname } = useLocation();
  const navRef = useRef<HTMLUListElement>(null);
  // Phones: the nav strip scrolls sideways. Fade its right edge while more tabs are hidden there.
  const [more, setMore] = useState(false);
  const check = () => {
    const ul = navRef.current;
    if (ul) setMore(ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 2);
  };
  // Bring the current page's tab into view after each route change.
  useEffect(() => {
    const ul = navRef.current;
    const on = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    // 48px = the faded right edge; a tab under the fade counts as hidden.
    if (ul && on && (on.offsetLeft < ul.scrollLeft || on.offsetLeft + on.offsetWidth > ul.scrollLeft + ul.clientWidth - 48)) {
      ul.scrollLeft = on.offsetLeft - 16;
    }
    check();
  }, [pathname]);
  return (
    <header className="glass sticky top-0 z-20 border-b border-line/80 shadow-[0_1px_12px_rgb(31_58_77/0.06)]">
      {/* Brand stripe across the top of every screen. */}
      <div aria-hidden="true" className="h-1 bg-gradient-to-r from-teal via-blue to-navy" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 px-4 sm:flex-nowrap sm:gap-x-4 sm:px-6">
        <div className="flex h-14 min-w-0 flex-1 basis-0 items-center gap-2.5 sm:flex-none sm:basis-auto">
          <Link to="/home" aria-label={t('app.home')} className="shrink-0 rounded-lg">
            <LogoMark />
          </Link>
          <span className="min-w-0 leading-tight">
            {/* Same target as the logo link, so it is skipped by keyboard and screen readers. */}
            <Link to="/home" tabIndex={-1} aria-hidden="true" className="block truncate text-[15px] font-bold tracking-tight text-navy">
              Matrix Track 2.0
            </Link>
            <CityChooser className="tap mt-0.5 inline-flex min-h-6 max-w-full items-center gap-1 rounded-full border border-teal/60 bg-hero px-2 text-xs font-semibold text-teal-ink hover:bg-teal/15">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              {/* Phones drop "Nagar Nigam" so the city name fits; the button's aria-label keeps the full name. */}
              <span className="truncate sm:hidden">{cityLabel(t).replace(/ (Nagar Nigam|नगर निगम)$/, '')}</span>
              <span className="hidden truncate sm:inline">{cityLabel(t)}</span>
              <span className="hidden shrink-0 underline sm:inline">· {t('city.change')}</span>
              <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
            </CityChooser>
          </span>
        </div>
        <div className="ml-auto flex h-14 shrink-0 items-center gap-1.5 sm:order-3 sm:gap-2">
          <DemoBadge />
          {user && (
          <button
            type="button"
            onClick={start}
            disabled={active}
            aria-label={t('nav.tourLabel')}
            className="tap inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 text-sm font-semibold text-navy hover:bg-hero disabled:opacity-50 sm:px-3"
          >
            <PlayCircle aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{t('nav.tour')}</span>
          </button>
          )}
          {user && (
          <button
            type="button"
            onClick={() => void logout()}
            aria-label={t('landing.logout')}
            className="tap inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 text-sm font-semibold text-navy hover:bg-hero sm:px-3"
          >
            <LogOut aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{t('landing.logout')}</span>
          </button>
          )}
          <LangToggle />
        </div>
        <nav aria-label={t('nav.label')} className="order-last w-full border-t border-line sm:order-2 sm:w-auto sm:min-w-0 sm:flex-1 sm:border-0">
          <ul
            ref={navRef}
            onScroll={check}
            className={`relative flex scroll-pr-12 gap-1 overflow-x-auto px-1 py-1.5 [scrollbar-width:none] sm:justify-center-safe [&::-webkit-scrollbar]:hidden ${more ? '[mask-image:linear-gradient(to_right,#000_calc(100%_-_3rem),transparent)]' : ''}`}
          >
            {nav.map(({ to, key }) => (
              <li key={key} className="shrink-0">
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `tap block rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                      isActive ? 'bg-navy text-white' : 'text-navy hover:bg-hero'
                    }`
                  }
                >
                  {t(`nav.${key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
