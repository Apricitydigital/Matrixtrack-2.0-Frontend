import type { IncomingMessage, ServerResponse } from 'node:http';

// Copied to demo-server/ in the Next app by `npm run export:amplify`. Next route handlers get a web Request;
// the demo handlers want Node's req and res. This is the whole bridge, with no relative imports so it copies as-is.
process.env.DEMO_DATA_DIR ??= 'demo-server/api-data';

type Req = IncomingMessage & { body?: unknown };
type Handler = (req: Req, res: ServerResponse) => unknown;

export async function run(handler: Handler, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers: Object.fromEntries(request.headers),
    socket: {},
    body: await request.json().catch(() => undefined), // no body or invalid JSON: the handler sees no body
  } as unknown as Req;
  const headers = new Headers();
  let status = 200;
  let finish!: (r: Response) => void;
  const done = new Promise<Response>((r) => (finish = r));
  const res = {
    get statusCode() {
      return status;
    },
    set statusCode(v: number) {
      status = v;
    },
    setHeader: (k: string, v: string | number | readonly string[]) => void headers.set(k, String(v)),
    end: (body?: string) => finish(new Response(body ?? null, { status, headers })),
  } as unknown as ServerResponse;
  await handler(req, res);
  return done;
}
