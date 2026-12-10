// End-to-end test of the change-impact workflow against a real MongoDB.
// Uses MONGODB_TEST_URI (default: local devintel_test) and skips when MongoDB is unreachable.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const uri = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/devintel_test';
process.env.JWT_SECRET ??= 'test-secret-that-is-long-enough-123';
process.env.DEMO_MODE = 'true';

let available = true;
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
} catch {
  available = false;
}
// The suite drops its database: refuse to run against anything not named as a test database.
if (available && !/test/i.test(mongoose.connection.name)) {
  await mongoose.disconnect();
  throw new Error(`Refusing to use non-test database "${mongoose.connection.name}"`);
}
if (available) await mongoose.connection.dropDatabase();

const { createApp } = await import('../server/app.js');
let server;
let base;
let token;

before(async () => {
  if (!available) return;
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  server?.close();
  if (available) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const call = async (path, { method = 'GET', body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

test('requirement change → impact analysis → revalidation (REQ-006, 5 MB → 2 MB + WebP)', { skip: !available && `MongoDB not reachable at ${uri}` }, async (t) => {
  let projectId;
  let req;
  let initialScore;
  const health = async () => (await call(`/projects/${projectId}/health`)).body.score;

  await t.test('demo login seeds the workspace', async () => {
    const login = await call('/auth/demo', { method: 'POST' });
    assert.equal(login.status, 200);
    token = login.body.token;
    projectId = (await call('/projects')).body.projects[0]._id;
    req = (await call(`/projects/${projectId}/requirements?search=REQ-006`)).body.requirements[0];
    assert.equal(req.key, 'REQ-006');
    assert.match(req.description, /5 MB in JPEG or PNG/);
    initialScore = await health();
  });

  await t.test('editing the requirement creates a version and lowers the health score', async () => {
    const edit = await call(`/requirements/${req._id}`, {
      method: 'PATCH',
      body: { description: 'Users can upload profile images up to 2 MB in JPEG, PNG or WebP format.' },
    });
    assert.equal(edit.status, 200);
    assert.equal(edit.body.changed, true);
    assert.equal(edit.body.requirement.status, 'CHANGED');
    assert.equal(edit.body.requirement.revision, req.revision + 1);
    const history = (await call(`/requirements/${req._id}/history`)).body.versions;
    assert.equal(history.length, 1);
    assert.match(history[0].description, /5 MB/);
    assert.ok((await health()) < initialScore);
  });

  await t.test('impact analysis finds the affected code and tests with evidence', async () => {
    const { status, body } = await call(`/requirements/${req._id}/impact-analysis`, { method: 'POST' });
    assert.equal(status, 201);
    const { changes, impacts } = body.report;
    assert.deepEqual(changes.find((c) => c.dimension === 'MAX_FILE_SIZE'), { dimension: 'MAX_FILE_SIZE', label: 'Maximum file size', before: '5 MB', after: '2 MB', direction: 'TIGHTENED' });
    assert.deepEqual(changes.find((c) => c.dimension === 'ALLOWED_FORMATS').added, ['WebP']);
    const direct = impacts.filter((i) => i.artifactType === 'SOURCE_FILE' && i.level === 'DIRECTLY_AFFECTED').map((i) => i.title).sort();
    assert.deepEqual(direct, ['server/controllers/uploadController.js', 'server/middleware/fileValidation.js']);
    const tests = impacts.filter((i) => i.artifactType === 'TEST').map((i) => i.level);
    assert.ok(tests.length >= 2 && tests.every((level) => level === 'REQUIRES_REVALIDATION'));
  });

  await t.test('a second analysis without new edits is rejected', async () => {
    assert.equal((await call(`/requirements/${req._id}/impact-analysis`, { method: 'POST' })).status, 409);
  });

  await t.test('revalidation verifies the requirement and restores the health score', async () => {
    const { status, body } = await call(`/requirements/${req._id}/revalidate`, { method: 'POST' });
    assert.equal(status, 200);
    assert.equal(body.requirement.status, 'VERIFIED');
    assert.equal(await health(), initialScore);
  });
});
