import { createHmac, randomBytes, scrypt, timingSafeEqual, type BinaryLike } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { promisify } from 'node:util';
import { isRole, type Role } from './users';

const scryptAsync = promisify(scrypt) as (password: BinaryLike, salt: BinaryLike, keylen: number) => Promise<Buffer>;
const KEY_LEN = 64;
export const COOKIE = 'mt_session';
export const SESSION_SECONDS = 8 * 60 * 60;

export type Session = { id: string; role: Role; exp: number };

/** Returns "scrypt$<saltHex>$<keyHex>", the form stored in USERS. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LEN);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

// Checked when the user ID is unknown, so a wrong ID costs the same scrypt work as a wrong password.
const DUMMY_HASH = `scrypt$${'00'.repeat(16)}$${'00'.repeat(KEY_LEN)}`;

export async function verifyPassword(password: string, stored = DUMMY_HASH): Promise<boolean> {
  const [kind, saltHex = '', keyHex = ''] = stored.split('$');
  const want = Buffer.from(keyHex, 'hex');
  const got = await scryptAsync(password, Buffer.from(saltHex, 'hex'), KEY_LEN);
  return kind === 'scrypt' && want.length === KEY_LEN && timingSafeEqual(got, want) && stored !== DUMMY_HASH;
}

/** SESSION_SECRET, or null when unset or shorter than 32 characters (then no session is made or accepted). */
export function getSecret(): string | null {
  const s = process.env.SESSION_SECRET ?? '';
  return s.length >= 32 ? s : null;
}

const mac = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest('base64url');

/** Cookie value: base64url(JSON{id,role,exp}) + "." + HMAC-SHA256 of that part. */
export function signSession(s: Session, secret: string): string {
  const body = Buffer.from(JSON.stringify({ id: s.id, role: s.role, exp: s.exp })).toString('base64url');
  return `${body}.${mac(body, secret)}`;
}

export function verifySession(token: string, secret: string | null, now = Date.now()): Session | null {
  if (!secret) return null;
  const [body, sig, extra] = token.split('.');
  if (!body || !sig || extra !== undefined) return null;
  const got = Buffer.from(sig);
  const want = Buffer.from(mac(body, secret));
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof s?.id !== 'string' || !isRole(s.role) || typeof s.exp !== 'number' || s.exp * 1000 <= now) return null;
    return { id: s.id, role: s.role, exp: s.exp };
  } catch {
    return null;
  }
}

/** The signed-in user from the request cookie, or null. Phase 3 data endpoints reuse this. */
export function getSession(req: IncomingMessage): Session | null {
  const raw = req.headers.cookie?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return raw ? verifySession(raw.slice(COOKIE.length + 1), getSecret()) : null;
}

/** Set-Cookie value. Secure everywhere except plain-http localhost, where browsers would drop it. */
export function sessionCookie(req: IncomingMessage, value: string, maxAge: number): string {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '');
  return `${COOKIE}=${value}; Max-Age=${maxAge}; Path=/api/demo; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`;
}
