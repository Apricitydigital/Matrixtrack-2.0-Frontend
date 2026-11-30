import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { join } from 'node:path';
import { isCityId, isDataFile, ROLE_FILES, trimForRole } from './_lib/access';
import { send, type Req } from './_lib/http';
import { getSession } from './_lib/session';

// The data folder sits outside the bundle (DEMO_DATA_DIR moves it when the demo runs inside another app).
const read = async (city: string, file: string) => JSON.parse(await readFile(join(process.cwd(), process.env.DEMO_DATA_DIR ?? 'api-data', city, `${file}.json`), 'utf8'));

/** GET ?city=<id>&file=<name>: one demo data file, trimmed for the signed-in user's role. */
export default async function handler(req: Req, res: ServerResponse) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const s = getSession(req);
  if (!s) return send(res, 401, { error: 'Not logged in' });
  const q = new URL(req.url ?? '', 'http://x').searchParams;
  const city = q.get('city');
  const file = q.get('file');
  // Strict allow-lists: nothing from the query reaches the path unless it is a known name.
  if (!isCityId(city) || !isDataFile(file)) return send(res, 400, { error: 'Bad request' });
  if (!ROLE_FILES[s.role].includes(file)) return send(res, 403, { error: 'Not allowed' });
  try {
    const data = await read(city, file);
    const cityFile = file === 'city' ? data : s.role === 'viewer' ? await read(city, 'city') : null;
    const assets = s.role === 'viewer' && file === 'inspections' ? await read(city, 'assets') : undefined;
    const body = trimForRole(s.role, file, data, cityFile, assets);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(JSON.stringify(body));
  } catch {
    send(res, 500, { error: 'Data unavailable' });
  }
}
