import { useTranslation } from 'react-i18next';
import { ArrowLeft, LogIn, LogOut } from 'lucide-react';
import { LangToggle } from '../../components/layout/LangToggle';
import { LogoMark } from '../../components/layout/Logo';
import { LOGIN_URL, SITE_URL } from '../../config';
import { logout, useAuth } from '../../lib/auth';

/** Slim top bar for the public pages: logo, EN/हिं and Log in / Log out (or Back on the login page). */
export function LandingBar({ onLoginPage = false }: { onLoginPage?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <header className="glass lp-bar sticky top-0 z-30 border-b border-line/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <a href={SITE_URL} aria-label={t('landing.homeLabel')} className="flex min-w-0 items-center gap-2.5 rounded-lg">
          <LogoMark className="size-8 shrink-0" />
          <span className="truncate text-[15px] font-bold tracking-tight text-navy">{t('app.product')}</span>
        </a>
        <div className="ml-auto flex min-w-0 shrink-0 items-center gap-2">
          <LangToggle />
          {onLoginPage ? (
            <a href={SITE_URL} className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-navy hover:bg-hero">
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t('landing.back')}
            </a>
          ) : user ? (
            <>
              {/* Phones: no room next to the logo, EN/हिं and Log out; the Log out button already shows you are logged in. */}
              <span className="hidden text-right text-xs leading-tight text-navy sm:block">
                <span className="block truncate font-semibold">{user.id}</span>
                <span className="block truncate text-muted">{t(`auth.role.${user.role}`)}</span>
              </span>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-semibold text-navy hover:bg-hero"
              >
                <LogOut aria-hidden="true" className="size-4" />
                {t('landing.logout')}
              </button>
            </>
          ) : (
            <a href={LOGIN_URL} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-navy px-4 text-sm font-semibold text-white">
              <LogIn aria-hidden="true" className="size-4" />
              {t('landing.login')}
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
