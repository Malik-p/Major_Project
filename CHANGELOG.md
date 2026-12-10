# Changelog

All notable changes to DevIntel are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed
- Server start-up: an occupied port is reported with a clear message and a clean exit
  instead of an unhandled `EADDRINUSE` stack trace.
- Impact engine: an `N * 1024 * 1024` expression no longer also produces a spurious
  1 MB size reference, which could flag unrelated lines as stale when a requirement
  changed away from 1 MB.

### Added
- Automated test suite (`npm test`, built-in `node:test`): impact engine, source
  inspection, health score, code review heuristics, AI JSON parsing and HTTP smoke tests.
- `server/app.js` with `createApp()`, so the API can be tested without MongoDB.
- CI runs the test suite, with a read-only token and cancellation of superseded runs.
- `.editorconfig`, `.nvmrc`, `engines` field and an issue-template chooser.
- Graceful shutdown on `SIGINT`/`SIGTERM`: in-flight requests finish and MongoDB is closed.
- `TRUST_PROXY` setting so the auth rate limit sees real client IPs behind a hosting proxy.
- `render.yaml` blueprint and a Render deployment guide in the README.
- End-to-end integration test of the change-impact workflow against MongoDB, run in CI
  with a MongoDB 7 service container.

### Changed
- Node.js 22 is now the documented minimum version.
- `.env.example` is saved without a UTF-8 byte-order mark.

## [1.0.0] - 2026-10-27

### Added
- Requirements management with automatic version history.
- Traceability graph linking requirements, tasks, commits, pull requests, files, tests and findings.
- Deterministic change-impact analysis with line-level evidence and confidence scores.
- Project health score (0-100) and risk list.
- Project assistant answering from stored data, with optional AI provider.
- Kanban board, code review, GitHub synchronisation and the seeded demo workspace.

[Unreleased]: https://github.com/Malik-p/Major_Project/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Malik-p/Major_Project/releases/tag/v1.0.0
