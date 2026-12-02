import type { ServerResponse } from 'node:http';
import { clientIp, send, type Req } from './_lib/http';
import { clearFails, isBlocked, recordFail } from './_lib/rateLimit';
import { getSecret, SESSION_SECONDS, sessionCookie, signSession, verifyPassword } from './_lib/session';
import { isDemoId } from './_lib/access';
import { findUser } from './_lib/users';

const WRONG = 'Wrong user ID or password';
const log = (event: string, id: unknown, ip: string) =>
  console.log(JSON.stringify({ event, id: String(id ?? '').slice(0, 64), ip, time: new Date().toISOString() }));

/** POST {id, password}. Sets the signed mt_session cookie on success. */
export default async function handler(req: Req, res: ServerResponse) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const secret = getSecret();
  if (!secret) {
    console.error('login: SESSION_SECRET is missing or shorter than 32 characters');
    return send(res, 503, { error: 'Login is not available' });
  }

  const ip = clientIp(req);
  let body: unknown;
  try {
    body = req.body; // Vercel's getter throws on invalid JSON
  } catch {
    body = undefined;
  }
  const { id, password } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  // A real (non-demo) ID gets the same 401 as a wrong password, so this login never says which accounts exist.
  const valid = typeof id === 'string' && id.length >= 1 && id.length <= 64 && isDemoId(id) && typeof password === 'string' && password.length >= 1 && password.length <= 256;
  // IDs match case-insensitively, so the per-ID limit counts every spelling as one ID.
  const keys = valid ? [`ip:${ip}`, `id:${id.toLowerCase()}`] : [`ip:${ip}`];

  if (keys.some((k) => isBlocked(k))) {
    log('login_blocked', id, ip);
    return send(res, 429, { error: 'Too many attempts. Try again later.' });
  }

  const user = valid ? await findUser(id) : undefined;
  const ok = await verifyPassword(valid ? password : '', user?.hash);
  if (!user || !ok) {
    keys.forEach((k) => recordFail(k));
    log('login_failed', id, ip);
    return send(res, 401, { error: WRONG });
  }

  clearFails(`id:${user.id.toLowerCase()}`);
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  res.setHeader('Set-Cookie', sessionCookie(req, signSession({ id: user.id, role: user.role, exp }, secret), SESSION_SECONDS));
  log('login_ok', user.id, ip);
  send(res, 200, { id: user.id, role: user.role });
}
