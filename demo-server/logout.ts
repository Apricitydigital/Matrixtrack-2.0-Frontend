import type { ServerResponse } from 'node:http';
import { send, type Req } from './_lib/http';
import { sessionCookie } from './_lib/session';

/** POST: clears the session cookie. */
export default function handler(req: Req, res: ServerResponse) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  res.setHeader('Set-Cookie', sessionCookie(req, '', 0));
  send(res, 200, { ok: true });
}
