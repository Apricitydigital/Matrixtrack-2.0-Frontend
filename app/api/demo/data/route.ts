import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isCityId, isDataFile, ROLE_FILES, trimForRole } from '../../../../demo/src/lib/access';
import { demoSession, json } from '../_lib/session';

export const dynamic = 'force-dynamic';

// Packaged with this route by outputFileTracingIncludes in next.config.mjs.
const read = async (city: string, file: string) => JSON.parse(await readFile(join(process.cwd(), 'demo', 'api-data', city, `${file}.json`), 'utf8'));

/** GET ?city=<id>&file=<name>: one demo data file, trimmed for the signed-in user's role. */
export async function GET(request: Request) {
  const s = await demoSession(request);
  if (!s) return json({ error: 'Not logged in' }, 401);
  const q = new URL(request.url).searchParams;
  const city = q.get('city');
  const file = q.get('file');
  // Strict allow-lists: nothing from the query reaches the path unless it is a known name.
  if (!isCityId(city) || !isDataFile(file)) return json({ error: 'Bad request' }, 400);
  if (!ROLE_FILES[s.role].includes(file)) return json({ error: 'Not allowed' }, 403);
  try {
    const data = await read(city, file);
    const cityFile = file === 'city' ? data : s.role === 'viewer' ? await read(city, 'city') : null;
    const assets = s.role === 'viewer' && file === 'inspections' ? await read(city, 'assets') : undefined;
    return json(trimForRole(s.role, file, data, cityFile, assets), 200, { 'Cache-Control': 'private, no-store' });
  } catch {
    return json({ error: 'Data unavailable' }, 500);
  }
}
