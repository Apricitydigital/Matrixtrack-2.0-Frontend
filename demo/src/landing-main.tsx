import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { i18nReady } from './i18n';
import LandingPage from './pages/LandingPage';
import './index.css';

// The public landing page: no router, no demo data. Its links are plain addresses.
// Signed out, an old real-app bookmark (/#comm_dashboard) lands here: send it to sign in. Page anchors (#how) have no "_".
if (import.meta.env.PROD && /^#[a-z]+_[a-z0-9_]+$/.test(location.hash)) location.replace('/login');
void i18nReady.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <LandingPage />
    </StrictMode>,
  );
});
