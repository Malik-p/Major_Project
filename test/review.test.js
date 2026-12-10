import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewSource } from '../server/services/review.js';
import { parseJsonResponse } from '../server/services/llm.js';

const REQ = { key: 'REQ-006', title: 'Profile image upload', description: 'Images up to 2 MB in JPEG, PNG or WebP format.' };
const titles = (findings) => findings.map((f) => f.title);

test('flags a size limit larger than the requirement, with a line citation', () => {
  const code = "import x from 'y';\nconst MAX_FILE_SIZE = 5 * 1024 * 1024;\nconst ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];";
  const [finding, ...rest] = reviewSource('fileValidation.js', code, REQ);
  assert.equal(rest.length, 0);
  assert.equal(finding.severity, 'HIGH');
  assert.equal(finding.verificationStatus, 'VERIFIED');
  assert.equal(finding.evidence, 'fileValidation.js L2: const MAX_FILE_SIZE = 5 * 1024 * 1024;');
});

test('flags missing and extra formats in the MIME allow-list', () => {
  const code = "const MAX_FILE_SIZE = 2 * 1024 * 1024;\nconst ALLOWED = ['image/jpeg', 'image/png', 'image/gif'];";
  const found = titles(reviewSource('v.js', code, REQ));
  assert.ok(found.some((t) => t.startsWith('WebP not accepted')));
  assert.ok(found.some((t) => t.startsWith('GIF accepted but not permitted')));
});

test('compliant code produces no findings', () => {
  const code = "const MAX_FILE_SIZE = 2 * 1024 * 1024;\nconst ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];";
  assert.deepEqual(reviewSource('v.js', code, REQ), []);
});

test('security heuristics are reported as UNVERIFIED', () => {
  const code = [
    'const q = await Product.find({ name: { $regex: req.query.q } });',
    'const token = Math.random().toString(36);',
    'await charge({ amount: req.body.amount });',
    'await User.create({ password: req.body.password });',
    'const pageSize = Number(req.query.pageSize);',
  ].join('\n');
  const findings = reviewSource('shop.js', code);
  assert.equal(findings.length, 5);
  assert.ok(findings.every((f) => f.verificationStatus === 'UNVERIFIED'));
  assert.equal(findings.filter((f) => f.severity === 'CRITICAL').length, 2);
});

test('safe variants of the same code are not flagged', () => {
  const code = [
    'const q = await Product.find({ name: { $regex: escapeRegex(req.query.q) } });',
    'const hash = await bcrypt.hash(req.body.password, 12);',
    'await User.create({ password: req.body.password });',
    'const pageSize = Math.min(Number(req.query.pageSize), 100);',
  ].join('\n');
  assert.deepEqual(reviewSource('shop.js', code), []);
});

test('parseJsonResponse accepts plain and fenced JSON', () => {
  assert.deepEqual(parseJsonResponse('{"a":1}'), { a: 1 });
  assert.deepEqual(parseJsonResponse('```json\n{"a":[1,2]}\n```'), { a: [1, 2] });
});

test('parseJsonResponse rejects invalid JSON with a 502 error', () => {
  assert.throws(() => parseJsonResponse('not json'), (error) => error.status === 502);
});
