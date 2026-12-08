const backendOrigin = (process.env.MATRIXTRACK_BACKEND_URL || 'https://api.matrixtrack20.in').replace(/\/+$/, '');
const publicApi = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL || '/backend';

/** @type {import('next').NextConfig} */
const config = {
  // Keep production builds from replacing files used by a running dev server.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  poweredByHeader: false,
  webpack(config, { dev }) {
    if (dev) config.cache = { type: 'memory' };
    return config;
  },
  // DEMO_BACKEND_URL is inlined at build time: Amplify console variables are not visible to route handlers at run time.
  env: { NEXT_PUBLIC_API_BASE_URL: publicApi, DEMO_BACKEND_URL: backendOrigin },
  // The demo data files are read from disk by /api/demo/data, so they must be packaged with that route.
  outputFileTracingIncludes: { '/api/demo/data': ['./demo/api-data/**'] },
  async rewrites() {
    return {
      // Signed out, the site root is the public landing page. The real app's setToken sets mt_portal (a routing hint,
      // not auth; the hash never reaches the server), so signed in "/" falls through to the real app.
      beforeFiles: [{ source: '/', missing: [{ type: 'cookie', key: 'mt_portal' }], destination: '/demo/landing.html' }],
      afterFiles: [
        { source: '/backend/:path*', destination: `${backendOrigin}/:path*` },
        // The demo is a single-page app built into public/demo; real files in public/demo are served first.
        { source: '/demo/:path*', destination: '/demo/index.html' },
      ],
    };
  },
};

export default config;