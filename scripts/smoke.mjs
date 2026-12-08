// Post-deploy check of the site's entry routes: node scripts/smoke.mjs [https://matrixtrack20.in]
// Signed-out "/" must be the landing page, not the demo shell (blank at "/") or the real app (bounces to /login).
const base = (process.argv[2] || 'https://matrixtrack20.in').replace(/\/+$/, '');
const checks = [
  ['/', 'Matrix Track 2.0 · Municipal Command Center', {}],
  ['/', 'MatrixTrack 2.0 Municipal Command Center', { cookie: 'mt_portal=1' }],
  ['/login', 'Sign in | MatrixTrack 2.0', {}],
  ['/demo', 'Matrix Track 2.0 · Demo', {}],
  ['/demo/commissioner', 'Matrix Track 2.0 · Demo', {}],
];
let failed = 0;
for (const [path, want, headers] of checks) {
  const res = await fetch(base + path, { headers, redirect: 'follow' }).catch((e) => ({ status: 0, text: async () => String(e) }));
  const title = (await res.text()).match(/<title>([^<]*)/)?.[1]?.replace(/&#x27;|&amp;/g, (m) => (m === '&amp;' ? '&' : "'"));
  const ok = res.status === 200 && title === want;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${path}${headers.cookie ? ' (signed in)' : ''}: ${res.status} "${title}"${ok ? '' : ` (want "${want}")`}`);
}
process.exit(failed ? 1 : 0);
