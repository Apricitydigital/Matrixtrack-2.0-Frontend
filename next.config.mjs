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
  env: { NEXT_PUBLIC_API_BASE_URL: publicApi },
  // The demo data files are read from disk by /api/demo/data, so they must be packaged with that route.
  outputFileTracingIncludes: { '/api/demo/data': ['./demo-server/api-data/**'] },
  // The real app moved from the root to /portal; old bookmarks keep working.
  async redirects() {
    return [{ source: '/municipal/:path*', destination: '/portal/municipal/:path*', permanent: false }];
  },
  async rewrites() {
    return [
      { source: '/backend/:path*', destination: `${backendOrigin}/:path*` },
      // The demo is a single-page app built into public/demo; real files in public/demo are served first.
      { source: '/demo/:path*', destination: '/demo/index.html' },
      // The public landing page is the site root.
      { source: '/', destination: '/demo/landing.html' },
    ];
  },
};

export default config;
