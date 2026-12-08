import { demoSession, json } from '../_lib/session';

export const dynamic = 'force-dynamic';

/** GET: the signed-in user {id, role}, or 401. */
export async function GET(request: Request) {
  const s = await demoSession(request);
  return s ? json(s) : json({ error: 'Not logged in' }, 401);
}
