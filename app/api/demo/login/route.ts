import handler from '../../../../demo-server/login';
import { run } from '../../../../demo-server/adapt';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => run(handler, request);
