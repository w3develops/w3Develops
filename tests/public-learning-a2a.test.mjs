import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';

test('A2A discovery resolves to a bounded public search service', { timeout: 20_000 }, async t => {
  const port = process.env.PUBLIC_A2A_TEST_PORT || '3208';
  const suppliedOrigin = process.env.PUBLIC_A2A_TEST_URL;
  const origin = suppliedOrigin || `http://127.0.0.1:${port}`;
  const cardUrl = origin + '/.well-known/agent-card.json';
  if (!suppliedOrigin) {
    const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port]);
    t.after(async () => {
      if (app.exitCode === null && app.signalCode === null) {
        const exited = once(app, 'exit');
        app.kill();
        await exited;
      }
    });
    for (let attempt = 0; attempt < 40; attempt++) {
      if (app.exitCode !== null || app.signalCode !== null) assert.fail('Next exited before the test could connect');
      try {
        const response = await fetch(cardUrl, { signal: AbortSignal.timeout(500) });
        await response.body?.cancel();
        break;
      } catch (error) {
        if (attempt === 39) throw error;
        await wait(100);
      }
    }
  }

  const card = await (await fetch(cardUrl)).json();
  assert.deepEqual(card.supportedInterfaces, [{
    url: 'https://w3develops.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0',
  }]);
  assert.equal(card.capabilities.streaming, false);

  const payload = {
    jsonrpc: '2.0', id: 'search', method: 'SendMessage', params: {
      message: { messageId: 'test-message', role: 'ROLE_USER', parts: [{ text: 'javascript study groups' }] },
    },
  };
  const endpoint = new URL(new URL(card.supportedInterfaces[0].url).pathname, origin);
  const send = (body, headers = {}) => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'A2A-Version': '1.0', ...headers },
    body: JSON.stringify(body),
  });
  const response = await send(payload);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.equal(response.headers.get('Content-Signal'), 'search=yes, ai-input=yes, ai-train=yes');
  assert.equal(response.headers.get('Set-Cookie'), null);
  const result = await response.json();
  assert.equal(result.id, 'search');
  const message = result.result.message;
  assert.equal(message.role, 'ROLE_AGENT');
  assert.ok(message.contextId);
  assert.equal(result.result.task, undefined);
  const links = [...message.parts[0].text.matchAll(/https:\/\/\S+/g)].map(([link]) => new URL(link));
  assert.ok(links.some(link => link.pathname === '/docs/guides/study-groups'));
  assert.ok(links.length <= 8);
  assert.ok(links.every(link => link.origin === 'https://w3develops.org'));

  const { id: _id, ...notification } = payload;
  const acknowledgment = await send(notification);
  assert.equal(acknowledgment.status, 204);
  assert.equal(await acknowledgment.text(), '');
  assert.equal((await (await send({ ...payload, id: null })).json()).id, null);

  const fileRequest = structuredClone(payload);
  fileRequest.params.message.parts = [{ url: 'https://example.invalid/file' }];
  assert.equal((await (await send(fileRequest)).json()).error.code, -32602);
  assert.equal((await (await send({ ...payload, method: 'SendStreamingMessage' })).json()).error.code, -32004);
  assert.equal((await (await send(payload, { 'A2A-Version': '0.3' })).json()).error.code, -32009);
  assert.equal((await send(payload, { Origin: 'https://example.invalid' })).status, 403);
  assert.equal((await send({ ...payload, padding: 'x'.repeat(2_048) })).status, 413);
});
