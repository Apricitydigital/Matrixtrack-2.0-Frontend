import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { canOpen, sampleWardId } from '../../lib/access';
import { loadCity, wards } from '../../data';
import { useAuth } from '../../lib/auth';
import { cityId } from '../../lib/city';
import { Skeleton } from '../../components/ui/Skeleton';

let ready = false;
let loading: Promise<void> | null = null;
/** Loads the chosen city's data once per page load (after login only), then warms the City overview code. */
export const loadCityData = () =>
  (loading ??= loadCity(cityId).then(() => {
    ready = true;
    void import('../../pages/CommissionerPage');
  }));

function Panel({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div role="alert" className="rounded-card border border-line bg-card p-6 sm:p-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Lock aria-hidden="true" className="size-6 shrink-0 text-teal-ink" />
          {title}
        </h1>
        <p className="mt-2">{body}</p>
        {children}
      </div>
    </div>
  );
}

/** Layout route for every app page: login first, then the city data, then the role's page check. */
export function RequireLogin() {
  const { t } = useTranslation();
  const { user, loading: checking } = useAuth();
  const { pathname, search, hash } = useLocation();
  const [loaded, setLoaded] = useState(ready);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (user && !loaded) loadCityData().then(() => setLoaded(true), () => setFailed(true));
  }, [user, loaded]);

  if (!checking && !user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search + hash)}`} replace />;
  if (failed) return <Panel title={t('access.failedTitle')} body={t('access.failedBody')} />;
  if (!user || !loaded) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Skeleton label={t('common.loading')} />
      </div>
    );
  }
  if (!canOpen(user.role, pathname, sampleWardId(wards))) {
    return (
      <Panel title={t('access.title')} body={t('access.body')}>
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/home" className="font-semibold text-teal-ink underline underline-offset-4">
            {t('access.home')}
          </Link>
          <Link to="/book" className="font-semibold text-teal-ink underline underline-offset-4">
            {t('access.book')}
          </Link>
        </p>
      </Panel>
    );
  }
  return <Outlet />;
}
