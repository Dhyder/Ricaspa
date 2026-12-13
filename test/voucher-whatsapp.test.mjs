import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequestPost } from '../functions/api/voucher-whatsapp.js';

test('voucher handoff requires Cloudflare verification and never initiates payment', async t => {
  const domain = 'ricaspa.pages.dev';
  const env = { TURNSTILE_SECRET_KEY: 'mock-secret-not-a-credential' };
  let calls = 0;
  let proof = { success: true, hostname: domain, action: 'voucher_request' };
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    calls++;
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(opts.body.get('secret'), env.TURNSTILE_SECRET_KEY);
    assert.equal(opts.body.get('response'), 'sample-token');
    if (!proof) throw new Error('offline');
    return Response.json(proof);
  });
  const input = { type: 'amount', value: '5000', gift: true, token: 'sample-token' };
  const request = (change = {}, bindings = env) => onRequestPost({
    request: new Request('https://' + domain + '/api/voucher-whatsapp', {
      method: 'POST', body: JSON.stringify({ ...input, ...change }),
    }),
    env: bindings,
  });
  assert.equal((await request({}, {})).status, 503);
  assert.equal((await request({ token: '' })).status, 400);
  assert.equal((await request({ type: 'discount' })).status, 400);
  assert.equal((await request({ value: '499' })).status, 400);
  assert.equal((await request({ value: '500e0' })).status, 400);
  assert.equal((await request({ type: 'service', value: 'constructor' })).status, 400);
  assert.equal(calls, 0);
  const res = await request();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const url = new URL((await res.json()).whatsappUrl);
  assert.equal(url.origin, 'https://wa.me');
  assert.match(url.searchParams.get('text'), /KES 5,000.*gift for someone else.*confirm payment and delivery/);
  const service = await request({ type: 'service', value: 'Swedish Massage (1 Hour)', gift: false });
  assert.equal(service.status, 200);
  assert.match(new URL((await service.json()).whatsappUrl).searchParams.get('text'), /Swedish Massage/);
  proof = { success: true, hostname: 'other.example', action: 'voucher_request' };
  assert.equal((await request()).status, 403);
  proof = { success: true, hostname: domain, action: 'booking' };
  assert.equal((await request()).status, 403);
  proof = { success: false, 'error-codes': ['timeout-or-duplicate'] };
  assert.equal((await request()).status, 403);
  proof = null;
  assert.equal((await request()).status, 503);
});
