import { execFile } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';

const productionIssuer = 'https://w3develops.org';
const clientId = 'w3develops-cli';
const scope = 'directory:read';

function getIssuer() {
  const issuer = process.env.DEVELOPER_API_TEST_ORIGIN ?? productionIssuer;
  if (issuer === productionIssuer) return issuer;

  const port = Number(/^http:\/\/127\.0\.0\.1:([1-9]\d{3,4})$/.exec(issuer)?.[1]);
  if (!(port >= 1024 && port <= 65535)) {
    throw new Error('The development issuer must be a loopback URL with a valid port.');
  }
  return issuer;
}

export async function searchPublicLearning(query) {
  const keywords = query.trim();
  if (!keywords || keywords.length > 160) {
    throw new Error('Enter search keywords between 1 and 160 characters.');
  }
  const url = new URL('/.well-known/search', getIssuer());
  url.searchParams.set('q', keywords);
  const result = await fetch(url, {
    headers: { Accept: 'text/markdown' },
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });
  if (!result.ok) throw new Error(`Public search failed (HTTP ${result.status}).`);
  if (result.headers.get('content-type')?.split(';', 1)[0] !== 'text/markdown') {
    throw new Error('Public search returned an unexpected response type.');
  }
  return result.text();
}

async function authorize(issuer, resource, verifier) {
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const state = randomBytes(32).toString('base64url');
  let resolveCode;
  let rejectCode;
  const callback = new Promise((resolve, reject) => { resolveCode = resolve; rejectCode = reject; });
  let accepted = false;
  const server = createServer((request, response) => {
    const host = '127.0.0.1:' + server.address().port;
    let address;
    try {
      address = new URL(request.url ?? '/', 'http://' + host);
    } catch {
      response.writeHead(400).end();
      return;
    }
    const suppliedState = Buffer.from(address.searchParams.get('state') ?? '');
    const expectedState = Buffer.from(state);
    const validState = suppliedState.length === expectedState.length && timingSafeEqual(suppliedState, expectedState);
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (accepted || request.method !== 'GET' || request.headers.host !== host ||
        address.origin !== 'http://' + host || address.pathname !== '/callback' ||
        address.searchParams.getAll('state').length !== 1 || !validState) {
      response.writeHead(400).end('This callback did not match the CLI request.');
      return;
    }
    accepted = true;
    const codes = address.searchParams.getAll('code');
    if (address.searchParams.has('error') || codes.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(codes[0])) {
      response.writeHead(400).end('Developer authorization did not complete. You can close this window.');
      rejectCode(new Error('Authorization declined or incomplete.'));
      return;
    }
    response.end('Developer authorization complete. You can close this window.');
    resolveCode(codes[0]);
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const redirectUri = 'http://127.0.0.1:' + server.address().port + '/callback';
  const request = new URL('/oauth/authorize', issuer);
  request.search = new URLSearchParams({
    client_id: clientId, scope, state, resource, response_type: 'code', redirect_uri: redirectUri,
    code_challenge: challenge, code_challenge_method: 'S256',
  }).toString();
  console.error('Open this URL to sign in and approve the request:\n' + request.href);
  const opener = { darwin: 'open', linux: 'xdg-open' }[process.platform];
  if (opener && process.env.DEVELOPER_API_NO_OPEN !== 'true') execFile(opener, [request.href], () => {});
  const timer = setTimeout(() => rejectCode(new Error('The authorization request timed out.')), 300_000);
  try {
    return { code: await callback, redirectUri };
  } finally {
    clearTimeout(timer);
    server.close();
  }
}

export async function readStudyGroups() {
  const issuer = getIssuer();
  const resource = issuer + '/api/developer/v1';
  const verifier = randomBytes(32).toString('base64url');
  const { code, redirectUri } = await authorize(issuer, resource, verifier);
  const response = await fetch(issuer + '/oauth/token', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      grant_type: 'authorization_code', client_id: clientId, resource, code, code_verifier: verifier, redirect_uri: redirectUri,
    }),
  });
  if (!response.ok) throw new Error(`Could not exchange the authorization code (HTTP ${response.status}).`);
  const { access_token: token } = await response.json();
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('The issuer did not return an access token.');
  try {
    const result = await fetch(resource + '/study-groups', {
      headers: { Authorization: `Bearer ${token}` }, redirect: 'error', signal: AbortSignal.timeout(10_000),
    });
    if (!result.ok) throw new Error(`Could not read the study-group directory (HTTP ${result.status}).`);
    return await result.json();
  } finally {
    await fetch(issuer + '/oauth/revoke', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5_000),
      body: new URLSearchParams({ client_id: clientId, token }),
    }).catch(() => {});
  }
}
