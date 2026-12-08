import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { i18nReady } from './i18n';
import LandingPage from './pages/LandingPage';
import './index.css';

// The public landing page: no router, no demo data. Its links are plain addresses.
// Signed out, an old real-app bookmark (/#comm_dashboard) lands here: send it to sign in. Page anchors (#how) have no "_".
// This tab still holds a real-app session (another tab cleared the shared mt_portal hint): restore the hint and reload "/" as the app.
// Key and cookie must match src/services/api.ts. No loop: the app clears both when the session is invalid.
if (import.meta.env.PROD && location.pathname === '/' && sessionStorage.getItem('matrixtrack_command_access_token')) {
  document.cookie = 'mt_portal=1; Path=/; SameSite=Lax';
  location.reload();
} else if (import.meta.env.PROD && /^#[a-z]+_[a-z0-9_]+$/.test(location.hash)) location.replace('/login');
void i18nReady.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <LandingPage />
    </StrictMode>,
  );
});
