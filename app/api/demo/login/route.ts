import { isDemoId, isRole } from '../../../../demo/src/lib/access';
import { BACKEND, cookie, json, MAX_AGE } from '../_lib/session';

export const dynamic = 'force-dynamic';

const WRONG = { error: 'Wrong user ID or password' };

/** POST {id, password}: checked by the backend (which also rate-limits); sets the mt_session cookie on success. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => undefined); // no body or invalid JSON
  const { id, password } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  // A real (non-demo) ID gets the same 401 as a wrong password, so this login never says which accounts exist.
  const valid = typeof id === 'string' && id.length >= 1 && id.length <= 64 && isDemoId(id) && typeof password === 'string' && password.length >= 1 && password.length <= 256;
  if (!valid) return json(WRONG, 401);

  let res: Response;
  try {
    const fwd = request.headers.get('x-forwarded-for');
    res = await fetch(`${BACKEND}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(fwd ? { 'X-Forwarded-For': fwd } : {}) },
      body: JSON.stringify({ email: id, password }),
      cache: 'no-store',
    });
  } catch {
    return json({ error: 'Login is not available' }, 503);
  }
  if (res.status === 401) return json(WRONG, 401);
  if (res.status === 429) return json({ error: 'Too many attempts. Try again later.' }, 429);
  if (res.status !== 200) return json({ error: 'Login is not available' }, 503);

  const { token, email, role } = await res.json().catch(() => ({}));
  if (typeof token !== 'string' || typeof email !== 'string' || !isRole(role)) return json({ error: 'Login is not available' }, 503);
  return json({ id: email, role }, 200, { 'Set-Cookie': cookie(request, token, MAX_AGE) });
}
