import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/demo/', // the demo is served under matrixtrack20.in/demo/
  // Two pages: the demo app (index.html) and the public landing page (landing.html), which the site serves at /.
  // Built straight into the Next app's public/demo (build output, not committed).
  build: {
    outDir: '../public/demo',
    emptyOutDir: true,
    rollupOptions: { input: { main: 'index.html', landing: 'landing.html' } },
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Login and data come from the Next app's real /api/demo routes (run `npm run dev` in the repo root).
    proxy: { '/api/demo': 'http://localhost:3000' },
    // Vite's default deny list plus api-data/, so dev never serves the demo data except through /api/demo/data.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/api-data/**'] },
  },
});
