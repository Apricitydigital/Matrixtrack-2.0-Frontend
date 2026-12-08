// Demo-wide settings. Nothing here connects to the real product.

/** Show [CONFIRM] planned features (City Health Score, Today's 3 actions, weekly review pack). */
export const SHOW_PLANNED = false;

/** WhatsApp number for the "Book a demo" click-to-chat link, digits only with country code. */
export const WHATSAPP_NUMBER = '918269631712';

/** Apps Script web app URL (ends in /exec) that adds each "Book a demo" request to our Google Sheet. See apps-script/Code.gs. Empty = off. */
export const BOOKINGS_URL = 'https://script.google.com/macros/s/AKfycbwCTCqAmuNTpxpLLRanMag8qZQdFBXiQWJLe2q4nsJ1-PG53aTCpp-8ep-86CQXtk9Hrw/exec';

/** Ward score bands (out of 100). Same meaning everywhere: green on track, amber watch, red act today. */
export const SCORE_BANDS = { green: 70, amber: 55 } as const;

/** Coverage and target-progress bands, in %. */
export const PERCENT_BANDS = { green: 75, amber: 65 } as const;

/** Cleanliness bands, in % clean (real product: 80%+ good, 60–80% fair, below 60% needs attention). */
export const CLEAN_BANDS = { green: 80, amber: 60 } as const;

/** Attendance bands, in %. */
export const ATTENDANCE_BANDS = { green: 90, amber: 85 } as const;

// Where the public site sits. Deployed: the landing page is the site root and sign in is the site's own /login.
// In dev only this repo runs, so landing and sign in are served under /demo/.
const BASE = import.meta.env.BASE_URL;
export const SITE_URL = import.meta.env.DEV ? `${BASE}landing.html` : '/';
export const LOGIN_URL = import.meta.env.DEV ? `${BASE}login` : '/login';
/** A demo app path ("/records") as a link from the landing page, which runs outside the demo router. */
export const demoHref = (to: string) => BASE.replace(/\/$/, '') + to;

export const LANG_STORAGE_KEY = 'mt-demo-lang';

/** City choice: "demo" is Demo Nagar Nigam; the others only swap in public place names (figures stay demo data). */
export { CITY_IDS, type CityId } from './lib/access';
export const CITY_STORAGE_KEY = 'mt-demo-city';
