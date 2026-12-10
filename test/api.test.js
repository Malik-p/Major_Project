// HTTP smoke tests for routes that answer before touching MongoDB.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-123';
process.env.DEMO_MODE = 'false';
const { createApp } = await import('../server/app.js');

let server;
let base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (path, options = {}) => {
  const res = await fetch(base + path, { ...options, headers: { 'content-type': 'application/json', ...options.headers } });
  return { status: res.status, headers: res.headers, body: await res.json() };
};

test('GET /api/health reports status and database mode', async () => {
  const { status, body } = await call('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.ok('mode' in body.database);
});

test('security headers are set by helmet', async () => {
  const { headers } = await call('/api/health');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
});

test('unknown routes return a JSON 404; unknown /api/v1 routes need a token first', async () => {
  const { status, body } = await call('/api/v1/nope');
  assert.equal(status, 401);
  assert.equal(body.error, 'Authentication required');
  const res = await call('/api/nope');
  assert.equal(res.status, 404);
  assert.match(res.body.error, /Route not found: GET \/api\/nope/);
});

test('protected routes reject missing and invalid tokens', async () => {
  assert.equal((await call('/api/v1/projects')).status, 401);
  const bad = await call('/api/v1/projects', { headers: { authorization: 'Bearer not-a-token' } });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error, 'Invalid or expired token');
  const expired = jwt.sign({ sub: 'x' }, process.env.JWT_SECRET, { expiresIn: -10 });
  assert.equal((await call('/api/v1/projects', { headers: { authorization: `Bearer ${expired}` } })).status, 401);
});

test('register validates input before touching the database', async () => {
  const { status, body } = await call('/api/v1/auth/register', { method: 'POST', body: JSON.stringify({ name: 'A', email: 'bad', password: 'short' }) });
  assert.equal(status, 400);
  assert.match(body.error, /valid email/);
});

test('auth config and demo login respect DEMO_MODE=false', async () => {
  assert.deepEqual((await call('/api/v1/auth/config')).body, { demoMode: false });
  assert.equal((await call('/api/v1/auth/demo', { method: 'POST' })).status, 403);
});

test('TRUST_PROXY sets the number of trusted proxy hops', () => {
  assert.equal(createApp().get('trust proxy'), false);
  process.env.TRUST_PROXY = '1';
  try {
    assert.equal(createApp().get('trust proxy'), 1);
  } finally {
    delete process.env.TRUST_PROXY;
  }
});
