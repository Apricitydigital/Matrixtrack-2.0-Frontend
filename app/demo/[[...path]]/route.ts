import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';

// The demo SPA shell. A rewrite to /demo/index.html does not work on Amplify: public/ is served by the CDN,
// not the Next server, so the rewrite fell through to the real app's [[...path]] and bounced to /login.
// Packaged with this route by outputFileTracingIncludes in next.config.mjs; its assets still come from public/demo.
// The signed-out "/" rewrite to /demo/landing.html lands here too on Amplify, so that path gets the landing page.
export async function GET(_req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path } = await params;
  const file = path?.join('/') === 'landing.html' ? 'landing.html' : 'index.html';
  const html = await readFile(join(process.cwd(), 'public', 'demo', file), 'utf8').catch((error: NodeJS.ErrnoException) => {
    // A fresh local dev checkout can serve sign-in before the demo is built.
    if (process.env.NODE_ENV === 'development' && file === 'landing.html' && error.code === 'ENOENT') return null;
    throw error;
  });
  if (html === null) return new Response(null, { status: 307, headers: { Location: '/login' } });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}
