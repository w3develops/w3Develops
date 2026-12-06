import assert from 'node:assert/strict';
import { test } from 'node:test';
import nextConfig from '../next.config.js';

const enforced = 'Content-Security-Policy';
const reportOnly = 'Content-Security-Policy-Report-Only';

test('CSP enforcement is opt-in and preserves the developer access restrictions', async t => {
  const previousSetting = process.env.CSP_ENFORCE;
  t.after(() => {
    if (previousSetting === undefined) delete process.env.CSP_ENFORCE;
    else process.env.CSP_ENFORCE = previousSetting;
  });

  const readHeaders = async () => {
    const routes = await nextConfig.headers();
    const byRoute = source => Object.fromEntries(routes.find(route => route.source === source).headers
      .map(({ key, value }) => [key, value]));
    return { site: byRoute('/:path*'), access: byRoute('/developer/access') };
  };

  delete process.env.CSP_ENFORCE;
  const defaultHeaders = await readHeaders();
  assert.equal(defaultHeaders.site[enforced], undefined);
  const basePolicy = defaultHeaders.site[reportOnly];
  assert.match(basePolicy, /(?:^|; )default-src 'self'(?:;|$)/);
  assert.match(basePolicy, /(?:^|; )object-src 'none'(?:;|$)/);
  assert.match(basePolicy, /; frame-ancestors 'self'$/);
  assert.equal(defaultHeaders.access[enforced], "frame-ancestors 'none'");
  assert.equal(defaultHeaders.access['X-Frame-Options'], 'DENY');
  assert.equal(defaultHeaders.access['Cache-Control'], 'private, no-store');

  process.env.CSP_ENFORCE = 'false';
  assert.deepEqual(await readHeaders(), defaultHeaders);

  process.env.CSP_ENFORCE = 'true';
  const previewHeaders = await readHeaders();
  assert.equal(previewHeaders.site[reportOnly], undefined);
  assert.equal(previewHeaders.site[enforced], basePolicy);
  assert.equal(previewHeaders.access[enforced], basePolicy.replace(/; frame-ancestors 'self'$/, "; frame-ancestors 'none'"));
  assert.deepEqual(previewHeaders.access, { ...defaultHeaders.access, [enforced]: previewHeaders.access[enforced] });
});
