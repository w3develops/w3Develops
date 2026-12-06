import { randomUUID } from 'node:crypto';
import { z } from 'zod/v4';
import { admit, smallBody } from '@/lib/developer-api/config';
import { PUBLIC_A2A_CONTENT_SIGNAL, PUBLIC_A2A_VERSION } from '@/lib/public-a2a';
import { SEARCH_QUERY_MAX, searchPublicDocs } from '@/lib/public-search';
import { SITE_URL } from '@/lib/site-pages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const mediaType = 'application/json';
const maxActive = 6;
let active = 0;
const headers = {
  'A2A-Version': PUBLIC_A2A_VERSION,
  'Cache-Control': 'no-store',
  'Content-Signal': PUBLIC_A2A_CONTENT_SIGNAL,
  'X-Content-Type-Options': 'nosniff',
};
const rpc = z.strictObject({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string().max(128), z.number().int(), z.null()]).optional(),
  method: z.string().min(1).max(64),
  params: z.unknown(),
});
const requestParams = z.strictObject({
  message: z.strictObject({
    messageId: z.string().min(1).max(128),
    role: z.literal('ROLE_USER'),
    parts: z.tuple([z.strictObject({
      text: z.string().trim().min(1).max(SEARCH_QUERY_MAX),
      mediaType: z.literal('text/plain').optional(),
    })]),
  }),
  configuration: z.strictObject({
    acceptedOutputModes: z.array(z.literal('text/plain')).max(1).optional(),
    returnImmediately: z.boolean().optional(),
  }).optional(),
});
const unsupported = new Set([
  'SendStreamingMessage', 'GetTask', 'ListTasks', 'CancelTask', 'SubscribeToTask',
  'CreateTaskPushNotificationConfig', 'GetTaskPushNotificationConfig',
  'ListTaskPushNotificationConfigs', 'DeleteTaskPushNotificationConfig', 'GetExtendedAgentCard',
]);

function error(code: number, message: string, id: string | number | null = null, status = 200) {
  return Response.json({ jsonrpc: '2.0', id, error: { code, message } }, {
    status,
    headers: status === 429 ? { ...headers, 'Retry-After': '60' } : headers,
  });
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== SITE_URL) return error(-32004, 'Origin is not allowed.', null, 403);
  if (request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() !== mediaType ||
      !['identity', null].includes(request.headers.get('content-encoding')?.toLowerCase() ?? null)) {
    return error(-32600, 'Send an uncompressed application/json request.', null, 415);
  }
  if (Number(request.headers.get('content-length')) > 2_048) return error(-32600, 'Request is too large.', null, 413);
  if (active >= maxActive || !admit('public-a2a', 30)) return error(-32004, 'Try again shortly.', null, 429);
  active += 1;
  try {
    const body = await smallBody(request, mediaType);
    if (body === null) return error(-32600, 'Send one bounded JSON-RPC request.', null, 400);
    let decoded: unknown;
    try {
      decoded = JSON.parse(body);
    } catch {
      return error(-32700, 'Invalid JSON.');
    }
    const envelope = rpc.safeParse(decoded);
    if (!envelope.success) return error(-32600, 'Invalid JSON-RPC request.');
    const { id, method, params } = envelope.data;
    if (id === undefined) return new Response(null, { status: 204, headers });
    const version = request.headers.get('a2a-version') ?? PUBLIC_A2A_VERSION;
    if (version !== PUBLIC_A2A_VERSION) return error(-32009, 'Only A2A 1.0 is supported.', id);
    if (unsupported.has(method)) return error(-32004, 'This agent supports single-message public search.', id);
    if (method !== 'SendMessage') return error(-32601, 'Method not found.', id);
    const input = requestParams.safeParse(params);
    if (!input.success) return error(-32602, 'Send one short plain-text message with learning-topic keywords.', id);
    const matches = searchPublicDocs(input.data.message.parts[0].text);
    // Only return compiled-in links and descriptions. The request text is not echoed.
    const text = matches.length
      ? matches.map(({ path, title, description }) => `${title} — ${SITE_URL}${path}\n${description}`).join('\n\n')
      : 'No matching public learning resources. Try shorter topic keywords.';
    return Response.json({
      jsonrpc: '2.0',
      id,
      result: { message: {
        messageId: randomUUID(), contextId: randomUUID(), role: 'ROLE_AGENT',
        parts: [{ text, mediaType: 'text/plain' }],
      } },
    }, { headers });
  } finally {
    active -= 1;
  }
}
