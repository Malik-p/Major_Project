import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectSource } from '../server/services/impact.js';

const MB = 1024 * 1024;
const bytesOnLine = (source, line) => inspectSource(source).sizeRefs.filter((r) => r.line === line).map((r) => r.bytes);

test('an MB expression yields only its MB value', () => {
  assert.deepEqual(bytesOnLine('const MAX = 5 * 1024 * 1024;', 1), [5 * MB]);
  assert.deepEqual(bytesOnLine('limits: { fileSize: 2.5 * 1024 * 1024 }', 1), [2.5 * MB]);
});

test('a KB expression is still detected', () => {
  assert.deepEqual(bytesOnLine('const THUMB = 200 * 1024;', 1), [200 * 1024]);
});

test('KB and MB expressions on one line are both detected', () => {
  assert.deepEqual(bytesOnLine('const a = 64 * 1024, b = 3 * 1024 * 1024;', 1).sort((x, y) => x - y), [64 * 1024, 3 * MB]);
});

test('size literals in strings and comments are detected', () => {
  assert.deepEqual(bytesOnLine("return res.status(413).json({ error: 'Image must be 5 MB or smaller' });", 1), [5 * MB]);
});
