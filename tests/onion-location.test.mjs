import assert from 'node:assert/strict';
import { test } from 'node:test';
import nextConfig from '../next.config.js';
import { ONION_ADDRESS } from '../src/lib/onion.ts';

// Tor Browser follows the Onion-Location header. On the homepage it once held
// the literal text ":path*" (issue #599), so it must be a plain address there.
test('Onion-Location sends the homepage to the onion root and keeps other paths', async () => {
  const onionRules = (await nextConfig.headers())
    .filter(route => route.headers.some(({ key }) => key === 'Onion-Location'))
    .map(route => [route.source, route.headers.find(({ key }) => key === 'Onion-Location').value]);

  assert.deepEqual(onionRules, [
    ['/', `http://${ONION_ADDRESS}/`],
    ['/:path+', `http://${ONION_ADDRESS}/:path+`],
  ]);
});
