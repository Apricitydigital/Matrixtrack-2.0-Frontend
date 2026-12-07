import { Skeleton } from './components/ui/Skeleton';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Layout } from './components/layout/Layout';
import { DemoStoreProvider } from './state/DemoStore';
import { TourProvider } from './features/tour/Tour';
import NotFoundPage from './pages/NotFoundPage';
import { RequireLogin } from './features/auth/RequireLogin';
import { LOGIN_URL } from './config';

// Dashboard pages read the demo data, so they load only inside RequireLogin, after the data is in.
// WelcomePage too: its demo video works out figures when the module loads.
const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const CommissionerPage = lazy(() => import('./pages/CommissionerPage'));
const RecordsPage = lazy(() => import('./pages/RecordsPage'));
const ZonePage = lazy(() => import('./pages/ZonePage'));
const WardPage = lazy(() => import('./pages/WardPage'));
const InspectionPage = lazy(() => import('./pages/InspectionPage'));
const UlbPage = lazy(() => import('./pages/UlbPage'));
const AttendancePage = lazy(() => import('./pages/AttendancePage'));
const PlantsPage = lazy(() => import('./pages/PlantsPage'));
const BookPage = lazy(() => import('./pages/BookPage'));

/** Deployed, sign in is the site's one login page; only dev (no site around the demo) keeps its own. */
function ToSiteLogin() {
  useEffect(() => {
    location.replace(`${LOGIN_URL}${location.search.includes('ended') ? '?ended=1' : ''}`);
  }, []);
  return null;
}
const LoginPage = import.meta.env.DEV ? lazy(() => import('./pages/LoginPage')) : ToSiteLogin;

/** Scroll to #hash targets (waiting for lazy content), or to the top when the page changes. */
function ScrollManager() {
  const { pathname, search, hash } = useLocation();
  const lastPath = useRef(pathname);
  useEffect(() => {
    const pathChanged = lastPath.current !== pathname;
    lastPath.current = pathname;
    if (!hash) {
      // Block body on purpose: newer browsers return a Promise from scrollTo, which React would treat as a cleanup.
      if (pathChanged) window.scrollTo(0, 0);
      return;
    }
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el || ++tries > 40) {
        window.clearInterval(timer);
        el?.scrollIntoView({ block: 'start' });
      }
    }, 75);
    return () => window.clearInterval(timer);
  }, [pathname, search, hash]);
  return null;
}

function Loading() {
  const { t } = useTranslation();
  return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8"><Skeleton label={t('common.loading')} /></div>;
}

export default function App() {
  return (
    <DemoStoreProvider>
      <TourProvider>
        <ScrollManager />
        <Suspense fallback={<Loading />}>
          <Routes>
            {/* The public landing page is its own page (landing.html); /demo/ opens the welcome page after login. */}
            <Route index element={<Navigate to="/home" replace />} />
            <Route path="login" element={<LoginPage />} />
            <Route element={<Layout />}>
              {/* Public: the landing footer links here, and it needs no city data. */}
              <Route path="book" element={<BookPage />} />
              <Route element={<RequireLogin />}>
                <Route path="home" element={<WelcomePage />} />
                <Route path="commissioner" element={<CommissionerPage />} />
                <Route path="commissioner/zone/:zoneId" element={<ZonePage />} />
                <Route path="commissioner/ward/:wardId" element={<WardPage />} />
                <Route path="commissioner/inspection/:id" element={<InspectionPage />} />
                <Route path="records" element={<RecordsPage />} />
                <Route path="ulb" element={<UlbPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="plants" element={<PlantsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </TourProvider>
    </DemoStoreProvider>
  );
}
