import { cookie, json } from '../_lib/session';

export const dynamic = 'force-dynamic';

/** POST: clears the session cookie. */
export function POST(request: Request) {
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, '', 0) });
}
