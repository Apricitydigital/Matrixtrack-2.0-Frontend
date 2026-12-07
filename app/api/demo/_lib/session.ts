import { isRole, type Role } from '../../../../demo/src/lib/access';

// The demo session is a backend-issued JWT kept in an httpOnly cookie; the backend decides who is logged in.
export const COOKIE = 'mt_session';
export const MAX_AGE = 8 * 60 * 60; // same lifetime as the backend's demo token
export const BACKEND = process.env.DEMO_BACKEND_URL;

export const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** Set-Cookie value. Secure everywhere except plain-http localhost, where browsers would drop it. */
export function cookie(request: Request, value: string, maxAge: number): string {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.get('host') ?? '');
  return `${COOKIE}=${value}; Max-Age=${maxAge}; Path=/api/demo; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`;
}

/** The signed-in demo user, checked with the backend on every call, or null. */
export async function demoSession(request: Request): Promise<{ id: string; role: Role } | null> {
  const raw = request.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  const token = raw?.slice(COOKIE.length + 1);
  if (!token) return null;
  try {
    const res = await fetch(`${BACKEND}/auth/demo-session`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (res.status !== 200) return null;
    const { email, role } = await res.json();
    return typeof email === 'string' && isRole(role) ? { id: email, role } : null;
  } catch {
    return null;
  }
}
