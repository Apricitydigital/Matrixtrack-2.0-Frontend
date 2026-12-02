import handler from '../../../../demo-server/data';
import { run } from '../../../../demo-server/adapt';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => run(handler, request);
