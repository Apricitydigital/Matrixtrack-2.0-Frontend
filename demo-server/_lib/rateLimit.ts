// shortcut: in-memory, per serverless instance; move to Postgres/Redis later.
const WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILS = 5;
// An IP can be a whole office behind one address, so it gets more tries than one user ID.
export const MAX_IP_FAILS = 20;
const fails = new Map<string, { count: number; until: number }>();

/** True once a key ("ip:..." or "id:...") has its limit of failed logins inside the 15-minute window. */
export function isBlocked(key: string, now = Date.now()): boolean {
  const f = fails.get(key);
  return !!f && f.until > now && f.count >= (key.startsWith('ip:') ? MAX_IP_FAILS : MAX_FAILS);
}

export function recordFail(key: string, now = Date.now()): void {
  const f = fails.get(key);
  if (f && f.until > now) f.count++;
  else fails.set(key, { count: 1, until: now + WINDOW_MS });
  if (fails.size > 10_000) for (const [k, v] of fails) if (v.until <= now) fails.delete(k);
}

export function clearFails(key: string): void {
  fails.delete(key);
}
