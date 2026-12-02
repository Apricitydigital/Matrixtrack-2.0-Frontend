import type { ServerResponse } from 'node:http';
import { send, type Req } from './_lib/http';
import { getSession } from './_lib/session';

/** GET: the signed-in user {id, role}, or 401. */
export default function handler(req: Req, res: ServerResponse) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const s = getSession(req);
  if (!s) return send(res, 401, { error: 'Not logged in' });
  send(res, 200, { id: s.id, role: s.role });
}
