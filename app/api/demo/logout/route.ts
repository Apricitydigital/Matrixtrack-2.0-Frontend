import handler from '../../../../demo-server/logout';
import { run } from '../../../../demo-server/adapt';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => run(handler, request);
