import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeHealth, computeMetrics, revalidationQueue } from '../server/services/health.js';

const req = (id, status, extra = {}) => ({ _id: id, key: `REQ-00${id}`, title: `Requirement ${id}`, status, revision: 1, ...extra });
const fullLinks = { TASK: 1, TEST: 1, COMMIT: 1, SOURCE_FILE: 1, PULL_REQUEST: 0, FINDING: 0 };
const state = (overrides = {}) => ({ requirements: [], tasks: [], findings: [], links: [], reports: [], tests: [], files: [], commits: [], pullRequests: [], counts: {}, ...overrides });

test('a fully traced, verified project scores 100 and is HEALTHY', () => {
  const health = computeHealth(state({ requirements: [req(1, 'VERIFIED')], counts: { 1: fullLinks } }));
  assert.equal(health.score, 100);
  assert.equal(health.grade, 'HEALTHY');
  assert.deepEqual(health.risks, []);
});

test('score = 100 - (12 x Critical + 5 x High + 2 x Medium + 1 x Low)', () => {
  // CHANGED without a report: CRITICAL; no tests while CHANGED: HIGH. Blocked task: MEDIUM.
  const health = computeHealth(state({
    requirements: [req(1, 'CHANGED')],
    counts: { 1: { ...fullLinks, TEST: 0 } },
    tasks: [{ key: 'TASK-001', status: 'BLOCKED', requirement: 1 }],
  }));
  assert.deepEqual([health.summary.critical, health.summary.high, health.summary.medium], [1, 1, 1]);
  assert.equal(health.score, 100 - 12 - 5 - 2);
  assert.equal(health.grade, 'HEALTHY'); // 81: healthy is 80 and above
});

test('risks are sorted by severity and numbered', () => {
  const health = computeHealth(state({
    requirements: [req(1, 'CHANGED')],
    counts: { 1: { ...fullLinks, TEST: 0 } },
    tasks: [{ key: 'TASK-001', status: 'BLOCKED', requirement: 1 }],
  }));
  assert.deepEqual(health.risks.map((r) => r.severity), ['CRITICAL', 'HIGH', 'MEDIUM']);
  assert.deepEqual(health.risks.map((r) => r.id), ['risk-1', 'risk-2', 'risk-3']);
});

test('grade boundaries: 80 HEALTHY, 79 NEEDS_ATTENTION, below 60 AT_RISK', () => {
  const withBlocked = (n) => computeHealth(state({ tasks: Array.from({ length: n }, (_, i) => ({ key: `TASK-${i}`, status: 'BLOCKED' })) }));
  assert.deepEqual([withBlocked(10).score, withBlocked(10).grade], [80, 'HEALTHY']);
  assert.deepEqual([withBlocked(11).score, withBlocked(11).grade], [78, 'NEEDS_ATTENTION']);
  assert.deepEqual([withBlocked(21).score, withBlocked(21).grade], [58, 'AT_RISK']);
});

test('the score never drops below 0 and grades AT_RISK', () => {
  const requirements = Array.from({ length: 10 }, (_, i) => req(i + 1, 'CHANGED'));
  const health = computeHealth(state({ requirements }));
  assert.equal(health.score, 0);
  assert.equal(health.grade, 'AT_RISK');
});

test('draft requirements are not penalised for missing tasks or tests', () => {
  assert.equal(computeHealth(state({ requirements: [req(1, 'DRAFT')] })).score, 100);
});

test('an analysed change moves from CRITICAL to HIGH and joins the revalidation queue', () => {
  const report = { _id: 'r1', requirement: 1, impacts: [{}, {}], gaps: [{}], risks: [] };
  const s = state({ requirements: [req(1, 'CHANGED')], counts: { 1: fullLinks }, reports: [report] });
  const health = computeHealth(s);
  assert.equal(health.summary.critical, 0);
  assert.ok(health.risks.some((r) => r.category === 'REQUIRES_REVALIDATION' && r.severity === 'HIGH'));
  assert.deepEqual(revalidationQueue(s).map((q) => [q.key, q.analyzed, q.affected, q.gaps]), [['REQ-001', true, 2, 1]]);
});

test('failing tests and unresolved high findings are risks; resolved findings are not', () => {
  const health = computeHealth(state({
    requirements: [req(1, 'VERIFIED')], counts: { 1: fullLinks },
    tests: [{ path: 'upload.test.js', name: 'rejects large files', status: 'FAILING', requirement: 1 }],
    findings: [
      { key: 'FIND-001', title: 'open', severity: 'HIGH', status: 'OPEN', requirement: 1 },
      { key: 'FIND-002', title: 'done', severity: 'CRITICAL', status: 'RESOLVED', requirement: 1 },
    ],
  }));
  assert.equal(health.summary.failingTests, 1);
  assert.equal(health.summary.unresolvedFindings, 1);
  assert.equal(health.score, 90);
});

test('computeMetrics reports coverage percentages', () => {
  const metrics = computeMetrics(state({
    requirements: [req(1, 'VERIFIED'), req(2, 'IMPLEMENTED'), req(3, 'DRAFT'), req(4, 'IN_PROGRESS')],
    counts: { 1: fullLinks, 2: { ...fullLinks, TEST: 0 } },
  }));
  assert.equal(metrics.requirements.requirementCoverage, 50);
  assert.equal(metrics.requirements.traceabilityCoverage, 25);
  assert.equal(metrics.requirements.withTests, 1);
});

test('computeMetrics handles an empty project', () => {
  const metrics = computeMetrics(state());
  assert.equal(metrics.requirements.requirementCoverage, 0);
  assert.equal(metrics.tasks.total, 0);
});
