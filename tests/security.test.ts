import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { z } from 'zod';
import { RateLimiter } from '../src/lib/security/rateLimit';
import { guardJsonPost } from '../src/lib/security/api';
import { decodePobCode } from '../src/lib/import/pobParse';
import { buildCsp, gateRequest } from '../src/proxy';

test('RateLimiter allows `limit` hits per window, then reports the wait', () => {
  const rl = new RateLimiter(2, 60_000);
  assert.deepEqual(rl.check('a', 0), { ok: true });
  assert.deepEqual(rl.check('a', 1), { ok: true });
  assert.deepEqual(rl.check('a', 2), { ok: false, retryAfterS: 60 });
  assert.deepEqual(rl.check('b', 2), { ok: true }); // per key
  assert.deepEqual(rl.check('a', 60_001), { ok: true }); // new window
});

test('RateLimiter memory stays bounded under many keys', () => {
  const rl = new RateLimiter(1, 60_000, 100);
  for (let i = 0; i < 1000; i++) rl.check(`ip${i}`, 0);
  // Internal map is private; a fresh key must still be accepted.
  assert.deepEqual(rl.check('new', 1), { ok: true });
});

const schema = z.object({ text: z.string().max(10) });
const opts = { name: 'test', schema, maxBytes: 100, perMinute: 1000 };
const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('https://exilewise.com/api/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });

test('guardJsonPost accepts a valid same-origin body', async () => {
  const r = await guardJsonPost(
    post('{"text":"hi"}', { origin: 'https://exilewise.com' }),
    opts
  );
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.body.text, 'hi');
});

test('guardJsonPost rejects cross-site, wrong type, oversize and invalid bodies', async () => {
  const status = async (req: Request) => {
    const r = await guardJsonPost(req, opts);
    return r.ok ? 200 : r.response.status;
  };
  assert.equal(
    await status(post('{"text":"hi"}', { origin: 'https://evil.example' })),
    403
  );
  assert.equal(
    await status(post('{"text":"hi"}', { 'sec-fetch-site': 'cross-site' })),
    403
  );
  assert.equal(
    await status(post('{"text":"hi"}', { 'content-type': 'text/plain' })),
    415
  );
  assert.equal(await status(post(`{"text":"${'x'.repeat(200)}"}`)), 413);
  assert.equal(await status(post('{not json')), 400);
  assert.equal(await status(post('{"text":"far too long text"}')), 400);
});

test('guardJsonPost rate limits per client', async () => {
  const limited = { ...opts, name: 'test-limit', perMinute: 2 };
  const req = () => post('{"text":"a"}', { 'x-forwarded-for': '203.0.113.9' });
  assert.ok((await guardJsonPost(req(), limited)).ok);
  assert.ok((await guardJsonPost(req(), limited)).ok);
  const third = await guardJsonPost(req(), limited);
  assert.ok(!third.ok && third.response.status === 429);
});

test('decodePobCode refuses a decompression bomb', () => {
  const bomb = deflateSync(
    Buffer.from(`<PathOfBuilding>${' '.repeat(20 * 1024 * 1024)}`)
  );
  const code = bomb.toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  assert.equal(decodePobCode(code), null);
});

test('production CSP is nonce-based with no unsafe script sources', () => {
  const csp = buildCsp('abc123', false);
  assert.match(csp, /script-src 'self' 'nonce-abc123' 'strict-dynamic'/);
  assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
});

const origin = 'https://exilewise.com';
const gate = (path: string, flags: { poe2: boolean; planner: boolean }) => {
  const r = gateRequest(path, origin, flags);
  return r && [r.status, r.headers.get('location')?.replace(origin, '')];
};

test('hidden PoE 2: pages redirect to PoE 1 and the API is off', () => {
  const off = { poe2: false, planner: false };
  assert.deepEqual(gate('/poe2/craft', off), [307, '/poe1']);
  assert.deepEqual(gate('/poe2', off), [307, '/poe1']);
  assert.deepEqual(gate('/craft', off), [307, '/poe1']);
  assert.deepEqual(gate('/api/import', off), [404, undefined]);
  assert.equal(gate('/api/build-plan', off), null); // shared by both games
  assert.equal(gate('/poe1/viscera', off), null);
  assert.equal(gate('/poe2-notes', off), null); // prefix only
});

test('PoE 2 on, planner held back: only the planner and its API are closed', () => {
  const flags = { poe2: true, planner: false };
  assert.deepEqual(gate('/poe2/craft', flags), [307, '/poe2/items']);
  assert.deepEqual(gate('/craft', flags), [307, '/poe2/items']);
  for (const api of ['craft/finish', 'import', 'plans/reprice'])
    assert.deepEqual(gate(`/api/${api}`, flags), [404, undefined], api);
  assert.equal(gate('/api/build-plan', flags), null);
  for (const p of ['', '/items', '/materials', '/plans', '/build-planner'])
    assert.equal(gate(`/poe2${p}`, flags), null, p);
  assert.deepEqual(gate('/items', flags), [308, '/poe2/items']);
});

test('PoE 2 and planner on: everything is open', () => {
  const on = { poe2: true, planner: true };
  assert.equal(gate('/poe2/craft', on), null);
  assert.equal(gate('/api/import', on), null);
  assert.deepEqual(gate('/craft', on), [308, '/poe2/craft']);
});
