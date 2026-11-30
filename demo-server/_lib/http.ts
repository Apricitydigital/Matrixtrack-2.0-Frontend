import type { IncomingMessage, ServerResponse } from 'node:http';

/** Vercel parses a JSON body into req.body; the Vite dev middleware does the same. */
export type Req = IncomingMessage & { body?: unknown };

export function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** First x-forwarded-for entry (set by Vercel), else the socket address. */
export function clientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  return (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
}
