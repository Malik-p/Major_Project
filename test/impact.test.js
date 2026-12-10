import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requirementConstraints, describeConstraints, detectChanges } from '../server/services/impact.js';

const MB = 1024 * 1024;
const v1 = { title: 'Profile image upload', description: 'Users can upload profile images up to 5 MB in JPEG or PNG format.', acceptanceCriteria: ['Files over 5 MB are rejected'] };
const v2 = { title: 'Profile image upload', description: 'Users can upload profile images up to 2 MB in JPEG, PNG or WebP format.', acceptanceCriteria: ['Files over 2 MB are rejected'] };

test('requirementConstraints extracts size, formats and quantities', () => {
  const c = requirementConstraints({ description: 'Allow 10 requests per 15 minutes for files up to 500 KB in jpg or png.' });
  assert.equal(c.maxSize, 500 * 1024);
  assert.deepEqual(c.formats, ['JPEG', 'PNG']);
  assert.deepEqual(c.quantities, { requests: 10, minutes: 15 });
});

test('requirementConstraints prefers the description over acceptance criteria', () => {
  const c = requirementConstraints({ description: 'Limit is 2 MB.', acceptanceCriteria: ['Reject files above 5 MB'] });
  assert.equal(c.maxSize, 2 * MB);
});

test('requirementConstraints falls back to acceptance criteria', () => {
  const c = requirementConstraints({ description: 'Upload a document.', acceptanceCriteria: ['Only PDF up to 1 MB'] });
  assert.equal(c.maxSize, MB);
  assert.deepEqual(c.formats, ['PDF']);
});

test('requirementConstraints returns empty constraints for plain text', () => {
  assert.deepEqual(requirementConstraints({ title: 'Login', description: 'Users can sign in.' }), { maxSize: null, formats: [], quantities: {} });
});

test('describeConstraints formats sizes for display', () => {
  assert.deepEqual(describeConstraints({ maxSize: 2 * MB, formats: ['PNG'], quantities: { requests: 5 } }), { maxSize: '2 MB', formats: ['PNG'], quantities: ['5 requests'] });
  assert.equal(describeConstraints({ maxSize: 512 * 1024, formats: [], quantities: {} }).maxSize, '512 KB');
});

test('detectChanges reports a tightened size limit and an added format', () => {
  const { changes } = detectChanges(v1, v2);
  const size = changes.find((c) => c.dimension === 'MAX_FILE_SIZE');
  assert.equal(size.before, '5 MB');
  assert.equal(size.after, '2 MB');
  assert.equal(size.direction, 'TIGHTENED');
  const formats = changes.find((c) => c.dimension === 'ALLOWED_FORMATS');
  assert.deepEqual(formats.added, ['WebP']);
  assert.deepEqual(formats.removed, []);
  assert.ok(changes.some((c) => c.dimension === 'ACCEPTANCE_CRITERIA'));
  assert.ok(changes.some((c) => c.dimension === 'DESCRIPTION'));
});

test('detectChanges reports relaxed, added and removed size limits', () => {
  assert.equal(detectChanges(v2, v1).changes.find((c) => c.dimension === 'MAX_FILE_SIZE').direction, 'RELAXED');
  assert.equal(detectChanges({ description: 'Upload a file.' }, { description: 'Upload up to 1 MB.' }).changes[0].direction, 'ADDED');
  assert.equal(detectChanges({ description: 'Upload up to 1 MB.' }, { description: 'Upload a file.' }).changes[0].direction, 'REMOVED');
});

test('detectChanges reports quantity changes', () => {
  const { changes } = detectChanges({ description: 'Allow 10 requests per minute.' }, { description: 'Allow 5 requests per minute.' });
  const q = changes.find((c) => c.dimension === 'QUANTITY');
  assert.deepEqual([q.unit, q.before, q.after], ['requests', 10, 5]);
});

test('detectChanges ignores whitespace and case-only edits', () => {
  const { changes } = detectChanges(v1, { ...v1, title: '  profile IMAGE   upload ', description: v1.description.toUpperCase() });
  assert.deepEqual(changes, []);
});
