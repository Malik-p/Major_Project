# DevIntel

**Requirement-to-Code Traceability and Automated Change-Impact Analysis Platform**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[Visual Proof](#visual-proof) • [Features](#features) • [Quick Start](#quick-start) • [Examiner Walkthrough](#usage-examples) • [Architecture](#architecture) • [Project Structure](#project-structure) • [Configuration](#configuration) • [API Reference](#api-reference-and-data-models) • [Roadmap](#roadmap)

DevIntel is a software engineering intelligence platform that maintains a persistent traceability graph in MongoDB and runs automated change-impact analysis across requirements, tasks, commits, source files, automated tests, and code review findings.

> [!IMPORTANT]
> DevIntel is built for local execution on Node.js and MongoDB and is not hosted at a public URL. When started outside production with `DEMO_MODE` enabled, the backend automatically seeds the ShopSphere e-commerce workspace and provides one-click demo login.

## Problem Statement

In standard engineering workflows, project artifacts live in isolated tools: specifications in Jira or Linear, source code and pull requests in GitHub, test results in CI logs, and security issues in code review threads. When a requirement changes, such as reducing an upload size limit from 5 MB to 2 MB or adding WebP support, teams manually search across repositories to determine which tasks, source files, and test suites break.

DevIntel connects every requirement to its implementation evidence inside a single queryable graph. Modifying a requirement triggers graph traversal, inspects stored source and test snapshots, cites exact line numbers where constraints fail, and recalculates the project health score.

## Visual Proof

### Interface Screenshots

| View | Preview |
|---|---|
| **Dashboard** | ![DevIntel Dashboard](assets/dashboard.png) |
| **Requirements Page** | ![DevIntel Requirements](assets/requirement.jpg) |
| **Change-Impact Report** | ![DevIntel Change-Impact Report](assets/change-impact-report.jpg) |

<!-- Placeholder: Place screenshot files in docs/images/ or update the relative paths above -->

### Comparison with Standard Tools

| Capability | DevIntel | Issue Trackers | Version Control |
|---|---|---|---|
| **Bidirectional Traceability Graph** | Persistent MongoDB links across 8 artifact types | Manual ticket links only | Commit and PR references only |
| **Automated Change-Impact Analysis** | Traverses graph on edit and cites source file lines | Not built in | File diffs only; no requirement diff |
| **Deterministic Health Scoring** | 0 to 100 formula with weighted severity deductions | Velocity or burndown charts only | CI pass or fail status only |
| **Evidence Verification Labels** | Separates `VERIFIED`, `AI SUGGESTION`, and `DEMO DATA` | Not applicable | Not applicable |

## Features

| Module | Execution Mode | Capabilities |
|---|---|---|
| **Requirements Management** | Deterministic | Unique keys (`REQ-xxx`), acceptance criteria editor, types (`FUNCTIONAL`, `SECURITY`, `PERFORMANCE`), priorities (`LOW` to `CRITICAL`), statuses (`DRAFT`, `READY`, `IN_PROGRESS`, `IMPLEMENTED`, `VERIFIED`, `CHANGED`, `AT_RISK`), search, and filtering. |
| **Requirement Versioning** | Deterministic | Automatic `RequirementVersion` snapshots on content edits, delta summaries, change timestamps, and impact status tracking. |
| **Change-Impact Analysis** | Deterministic | Graph traversal on requirement updates classifying `DIRECTLY_LINKED`, `POTENTIALLY_AFFECTED`, and `REQUIRES_REVALIDATION` artifacts with confidence scores and line-cited evidence. |
| **Traceability Visualizer** | Deterministic | Interactive relationship map displaying linked artifact counts, node connections, and an inspection drawer with stored source snapshots. |
| **Task Board** | Deterministic | Five-column Kanban board (`TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`, `BLOCKED`), sprint assignment, effort estimates, dependencies, and requirement badges. |
| **Project Health and Risk Engine** | Deterministic | Automated risk detector evaluating missing tests, unassigned or blocked tasks, unresolved findings, and unvalidated changes to compute a 0 to 100 health score. |
| **Project Assistant** | Deterministic / Optional LLM | Grounded Q&A over project records. Runs deterministically from MongoDB (`DATABASE-BACKED · NO AI`) or with an LLM (`AI SUGGESTION`) when configured. |
| **AI Requirement Analysis** | Optional LLM | Decomposes natural language requirements into acceptance criteria, edge cases, validation rules, development tasks, and test cases. |
| **AI Code Review** | Optional LLM | Evaluates source code against requirement context to generate structured findings with severity, confidence, and code excerpts. |
| **GitHub Integration** | Live API / Demo Fallback | Syncs commits, pull requests, and modified files via GitHub REST API v3, inferring links when commit messages cite requirement or task keys. |
| **Authentication and Security** | Deterministic | JWT Bearer tokens (7-day expiry), `bcryptjs` hashing (12 rounds), Helmet headers, CORS restriction, owner-based authorization, and rate limiting on `/api/v1/auth`. |

## Quick Start

### Prerequisites

* **Node.js** 22 or newer (see `.nvmrc`; CI uses Node.js 22)
* **npm**
* **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### Installation and Local Launch

```bash
git clone [https://github.com/Malik-p/Major_Project.git](https://github.com/Malik-p/Major_Project.git)
cd Major_Project
npm install

# Create .env from template (macOS / Linux)
cp .env.example .env

# Windows PowerShell alternative:
# Copy-Item .env.example .env
```

Open `.env` and set `JWT_SECRET` to a private random string of at least 24 characters:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/devintel
JWT_SECRET=replace-with-a-private-random-value-of-at-least-24-characters
CLIENT_URL=http://localhost:5173
```

Start the Express API server and Vite frontend concurrently:

```bash
npm run dev
```

* **Frontend:** `http://localhost:5173`
* **Backend API:** `http://localhost:4000`
* **Health Check:** `http://localhost:4000/api/health`

The ShopSphere demo workspace seeds automatically on first start when `DEMO_MODE` is not `false`.

### Demo Credentials

* **One-click login:** Click **Launch Demo Workspace** on the login page, or open `http://localhost:5173/demo`
* **Email:** `demo@devintel.local`
* **Password:** `DevIntelDemo123!`

### Production Build

```bash
npm run build
npm start
```

Running `npm start` serves both the REST API and the compiled frontend bundle on `http://localhost:4000`.

### Deploying to Render

The repository includes a [`render.yaml`](render.yaml) blueprint that runs the API and the built frontend as one free web service.

1. Create a free MongoDB Atlas cluster, add a database user, and allow network access from `0.0.0.0/0` (the free Render plan has no fixed outbound IP).
2. In Render choose **New → Blueprint**, select this repository, and paste the Atlas connection string as `MONGODB_URI` when asked.
3. Render builds with `npm ci --include=dev && npm run build`, starts with `npm start`, generates `JWT_SECRET`, and checks `/api/health`.

With `DEMO_MODE=true` the demo workspace is seeded on first start, so the deployed app can be opened with the one-click demo login. On redeploy Render sends `SIGTERM`; the server finishes in-flight requests and closes MongoDB before exiting. Free services sleep when idle, so the first request after a pause takes about 30 seconds.

## Usage Examples

### Examiner Demonstration Walkthrough

The seeded **ShopSphere** e-commerce workspace contains 10 requirements, 33 tasks across 4 sprints, 23 commits, 9 pull requests, 15 source files, 8 test suites with stored source snapshots, 10 review findings, and an activity log connected through `TraceabilityLink` records.

1. **Enter the Demo Workspace:** Open `http://localhost:5173` and select **Launch Demo Workspace** (or open `http://localhost:5173/demo`). Standard registration and login remain active.
2. **Inspect the Dashboard Baseline:** Confirm the computed project health score, requirement coverage, traceability coverage, open risks, and `Needs revalidation: 0`.
3. **Trace REQ-006:** Open **Requirements** and select **REQ-006** ("Users can upload profile images up to 5 MB in JPEG or PNG format."). Inspect the linked chain: 6 acceptance criteria, `TASK-021`, `TASK-022`, `TASK-023`, commits `abc1230`, `def4564`, `a9e7890`, PR #42, `uploadController.js`, `fileValidation.js`, `storageService.js`, `upload.test.js`, `fileValidation.test.js`, and `FIND-006`. Click any node to open the details drawer and view stored code snapshots.
4. **Modify the Requirement:** Select **Edit requirement**, update the description to "Users can upload profile images up to 2 MB in JPEG, PNG or WebP format.", and save. The requirement increments to revision 2, transitions to `CHANGED`, and records a `RequirementVersion` snapshot.
5. **Run Change-Impact Analysis:** Click **Analyze Change Impact**. Inspect the report:
   * **Constraint Diff:** `5 MB` to `2 MB`; `JPEG, PNG` to `JPEG, PNG, + WebP`.
   * **Directly Affected:** `TASK-022`, `fileValidation.js` (line 2 `MAX_FILE_SIZE = 5 * 1024 * 1024`, line 3 MIME allow-list missing WebP), and `uploadController.js` (line 8 multer `fileSize` limit).
   * **Potentially Affected:** `TASK-021`, `TASK-023`, the 3 linked commits, and PR #42.
   * **Requires Revalidation:** `upload.test.js`, `fileValidation.test.js`, and `FIND-006`.
   * **Risks and Verification:** Line-cited gaps, severity-ranked risks (`HIGH` for unmet size limit; `MEDIUM` for missing WebP support and stale tests), confidence scores, and verification statuses. `VERIFIED` appears only where the engine inspected the stored source snapshot, test snapshot, or requirement text.
6. **Verify Health Score Update:** Return to the Dashboard. Confirm the revalidation banner, `Needs revalidation: 1 (REQ-006)`, and the lowered health score.
7. **Query the Project Assistant:** Ask "Why is REQ-006 at risk?", "Which tasks are affected by REQ-006?", "Which files are linked to the profile image requirement?", or "Show requirements without linked tests." Without an `AI_API_KEY`, answers compute deterministically from MongoDB and display `DATABASE-BACKED · NO AI`. When an LLM is configured and invoked, answers display `AI SUGGESTION`.

> [!TIP]
> To restore `REQ-006` to its initial `5 MB` JPEG/PNG state between evaluations, open **Settings** and click **Reset demo workspace**, or run `npm run seed`.

## Architecture

### System Context

```mermaid
graph TD
    Client["React 19 / Vite 6 SPA\nTailwind CSS 4 + Lucide Icons"]
    API["Express.js 4 REST API\nNode.js ESM"]
    DB[("MongoDB\n13 Mongoose Models")]
    GitHub["GitHub REST API v3\nCommits, PRs, Files"]
    LLM["OpenAI / OpenAI-Compatible LLM\nAnalysis, Review, Assistant"]

    Client -->|HTTP / JWT Bearer| API
    API -->|Mongoose ODM| DB
    API -.->|REST / Bearer Token| GitHub
    API -.->|JSON Chat Completion| LLM
```

### Traceability Chain

```mermaid
flowchart LR
    REQ["Requirement\nKey, Title, Type, Status"] --> AC["Acceptance\nCriteria"]
    REQ --> TASK["Tasks\nKanban, Assignee"]
    TASK --> COMMIT["Commits\nSHA, Author, Message"]
    COMMIT --> FILE["Source Files\nPath, Summary"]
    REQ --> TEST["Tests\nStatus, Path"]
    REQ --> FIND["Findings\nSeverity, Evidence"]
    REQ --> IA["Impact Analysis\nDelta & Revalidation"]
```

### Change-Impact Execution Sequence

```mermaid
sequenceDiagram
    participant UI as React SPA
    participant API as Express Route (api.js)
    participant Impact as impact.js
    participant DB as MongoDB
    participant Health as health.js

    UI->>API: PATCH /api/v1/requirements/:id
    API->>DB: Save RequirementVersion snapshot and set status CHANGED
    UI->>API: POST /api/v1/requirements/:id/impact-analysis
    API->>Impact: Traverse TraceabilityLink graph
    Impact->>DB: Fetch linked tasks, commits, PRs, source/test snapshots, findings
    Impact-->>API: Return classified impacts, line-cited gaps, risks, confidence
    API->>DB: Persist ImpactAnalysis record
    UI->>API: GET /api/v1/projects/:id/health
    API->>Health: Evaluate open risks and deduction weights
    Health-->>UI: Updated 0-100 Health Score and risk list
```

### Project Health Score Formula

`server/services/health.js` starts from 100 points and deducts weighted penalties for every detected risk:

$$
\text{HealthScore} = \max\left(0, \min\left(100, 100 - P\right)\right), \quad \text{where } P = \sum_{r \in \text{Risks}} \text{Weight}(\text{Severity}_r)
$$

| Risk Severity | Points Deducted |
|---|---:|
| `CRITICAL` | 12 |
| `HIGH` | 5 |
| `MEDIUM` | 2 |
| `LOW` | 1 |

| Risk Category | Severity | Deduction |
|---|---|---:|
| Changed requirement without impact analysis | `CRITICAL` | 12 |
| Unresolved `CRITICAL` finding | `CRITICAL` | 12 |
| Requirement without linked tests | `HIGH` | 5 |
| Requirement without implementation tasks | `HIGH` | 5 |
| Unresolved `HIGH` finding | `HIGH` | 5 |
| Failing automated test | `HIGH` | 5 |
| Requirement awaiting revalidation | `HIGH` | 5 |
| Requirement marked `AT_RISK` | `HIGH` | 5 |
| Blocked task | `MEDIUM` | 2 |
| Missing commit traceability | `MEDIUM` | 2 |

### Security and Rate-Limiting Bounds

* **Authentication:** JWT Bearer tokens (7-day expiry) and `bcryptjs` password hashing (12 rounds).
* **Auth Rate Limiting:** `express-rate-limit` restricts `/api/v1/auth` routes to 100 requests per 15-minute window (`15 * 60 * 1000` ms) per IP address.
* **HTTP Protection:** Helmet headers, CORS bound to `CLIENT_URL`, owner-based authorization, and centralized error handling (`server/middleware/errors.js`).

### Continuous Integration Pipeline

`.github/workflows/ci.yml` runs on `ubuntu-latest` for every push and pull request targeting `main`:

1. Checkout code via `actions/checkout@v4`.
2. Set up Node.js 22 via `actions/setup-node@v4` with npm caching.
3. Install dependencies with `npm ci`.
4. Validate server syntax by running `node --check` on every `.js` file under `server/`.
5. Run the automated test suite with `npm test`, including the integration test against a MongoDB 7 service container.
6. Build the frontend bundle with `npm run build`.

The workflow uses a read-only `GITHUB_TOKEN` and cancels superseded runs on the same branch.

### Automated Tests

```bash
npm test
```

Tests use Node's built-in `node:test` runner (no extra dependencies). Only the integration test needs MongoDB; none need an AI key:

| File | Covers |
|---|---|
| `test/impact.test.js` | Constraint extraction and change detection (size, formats, numeric limits, criteria) |
| `test/inspect-source.test.js` | Line-level detection of size limits in source code |
| `test/health.test.js` | Health score formula, grade boundaries, risk ordering, coverage metrics |
| `test/review.test.js` | Requirement mismatch findings, security heuristics, AI JSON parsing |
| `test/api.test.js` | HTTP smoke tests: health endpoint, security headers, auth guard, input validation |
| `test/integration.test.js` | End-to-end against MongoDB: edit REQ-006 → version history → impact report → revalidation → health score |

The integration test uses `MONGODB_TEST_URI` (default `mongodb://127.0.0.1:27017/devintel_test`), drops that database before and after the run, refuses any database whose name does not contain `test`, and is skipped when MongoDB is not reachable. CI runs it against a MongoDB 7 service container.

## Project Structure

```text
Major_Project/
├── .github/
│   ├── ISSUE_TEMPLATE/         # Bug report and feature request templates
│   ├── workflows/ci.yml        # GitHub Actions CI pipeline
│   ├── CODEOWNERS
│   └── pull_request_template.md
├── server/
│   ├── config/db.js            # MongoDB connection with fallback URI
│   ├── demo/                   # ShopSphere seeder and stored source snapshots
│   ├── middleware/             # JWT auth and centralized error handling
│   ├── models/index.js         # 13 Mongoose schemas and indexes
│   ├── routes/api.js           # REST API handlers under /api/v1
│   ├── services/               # impact, health, traceability, assistant, review, github, llm, activity
│   ├── utils/                  # Async route wrapper and error helpers
│   ├── index.js                # Express app bootstrap and static asset serving
│   └── seed.js                 # CLI seed script
├── src/
│   ├── components/             # ImpactReport.jsx, Traceability.jsx, ui.jsx
│   ├── services/api.js         # Axios API client
│   ├── App.jsx                 # React 19 shell, Dashboard, Kanban, Assistant
│   ├── main.jsx                # React entry point
│   ├── intelligence.css
│   └── styles.css
├── .env.example
├── CONTRIBUTING.md
├── PROJECT_DEVELOPMENT.md
├── package.json
└── vite.config.js
```

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `4000` | Express API listening port. |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/devintel` | Primary MongoDB connection string. |
| `MONGODB_FALLBACK_URI` | No | Empty | Secondary local MongoDB URI used if the primary connection fails. |
| `JWT_SECRET` | Yes | None | Private random signing key of at least 24 characters. |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin for the frontend. |
| `DEMO_MODE` | No | Enabled outside production | `true` or `false`. Auto-seeds ShopSphere and enables one-click demo login. |
| `TRUST_PROXY` | No | Not set | Number of reverse-proxy hops in front of the API (`1` on Render). Makes the auth rate limit see real client IPs. |
| `GITHUB_TOKEN` | No | Empty | GitHub personal access token for live REST API v3 sync. |
| `AI_PROVIDER` | No | `openai` | Accepted values: `openai` (default) or `openai-compatible`. Case-insensitive; converted to lowercase internally. |
| `AI_API_KEY` | No | Empty | API key for LLM-assisted analysis, code review, and assistant queries. |
| `AI_MODEL` | No | Provider default | Target chat completion model name. |
| `AI_BASE_URL` | No | Provider default | Custom base URL for `openai-compatible` endpoints. |

## API Reference and Data Models

<details>
<summary><strong>13 Mongoose Models</strong></summary>

1. `User`: Account details, unique email, bcrypt password hash.
2. `Project`: Workspace name, GitHub repository metadata, owner and member ObjectIds.
3. `Requirement`: Key (`REQ-xxx`), title, description, type, priority, status, acceptance criteria, revision count.
4. `RequirementVersion`: Version history snapshots, delta summary, timestamp, impact status.
5. `Task`: Key (`TASK-xxx`), title, requirement reference, Kanban status, priority, assignee, estimate, dependencies, sprint.
6. `Sprint`: Name, status (`PLANNED`, `ACTIVE`, `COMPLETED`), start and end dates.
7. `Commit`: SHA, message, author, timestamp, affected files list, demo flag.
8. `PullRequest`: PR number, title, state (`open`, `merged`, `closed`), changed files list.
9. `SourceFile`: Path, language, functional summary, stored source snapshot, task and requirement links.
10. `Test`: Name, test file path, execution status (`PASSING`, `FAILING`, `UNKNOWN`), last run date.
11. `Finding`: Key (`FIND-xxx`), title, severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`), category, description, evidence excerpt, confidence, verification status.
12. `TraceabilityLink`: Persistent requirement-to-artifact mapping with composite unique index.
13. `ImpactAnalysis`: Previous vs. current requirement snapshot, classified impacts array, confidence, verification status.

</details>

<details>
<summary><strong>REST API Endpoints</strong></summary>

All routes under `/api/v1` require `Authorization: Bearer <token>` except `/auth/register`, `/auth/login`, and `/auth/demo`.

| Resource | Method and Route | Description |
|---|---|---|
| **Auth** | `POST /auth/register` | Register user, hash password, issue JWT. |
| | `POST /auth/login` | Validate credentials and issue JWT. |
| | `GET /auth/me` | Return authenticated user profile. |
| | `POST /auth/demo` | One-click login for seeded demo workspace when `DEMO_MODE` is enabled. |
| | `POST /demo/reset` | Reset ShopSphere workspace (demo account only). |
| **Projects** | `GET /projects` | List projects for the authenticated user. |
| | `POST /projects` | Create project with optional GitHub repository URL. |
| | `PATCH /projects/:projectId` | Update project metadata. |
| | `DELETE /projects/:projectId` | Cascade delete project and linked artifacts. |
| **Dashboard & Health** | `GET /projects/:projectId/dashboard` | Compute coverage, task, finding, and traceability counts. |
| | `GET /projects/:projectId/health` | Run risk engine and return 0 to 100 health score. |
| | `GET /projects/:projectId/activity` | Fetch chronological project activity timeline. |
| **Requirements** | `GET /projects/:projectId/requirements` | Filter requirements by `search`, `status`, `priority`, or `type`. |
| | `POST /projects/:projectId/requirements` | Create requirement with acceptance criteria. |
| | `GET /requirements/:requirementId` | Fetch single requirement details. |
| | `PATCH /requirements/:requirementId` | Update requirement and snapshot `RequirementVersion`. |
| | `GET /requirements/:requirementId/history` | List version snapshots for a requirement. |
| | `POST /requirements/:requirementId/analyze` | Decompose requirement into acceptance criteria, edge cases, tasks, and tests. |
| **Change Impact** | `GET /projects/:projectId/impact-analysis` | List all change-impact reports for a project. |
| | `POST /requirements/:requirementId/impact-analysis` | Run constraint diff and graph traversal on a modified requirement. |
| | `POST /requirements/:requirementId/revalidate` | Resolve open impact report and mark requirement verified. |
| **Tasks** | `GET /projects/:projectId/tasks` | List tasks with populated requirement references. |
| | `POST /projects/:projectId/tasks` | Create task linked to a requirement and sprint. |
| | `PATCH /tasks/:taskId` | Update Kanban status, assignee, priority, or dependencies. |
| **Traceability** | `GET /projects/:projectId/traceability` | Fetch full requirement traceability matrix. |
| | `GET /projects/:projectId/traceability/:requirementId` | Fetch all linked artifacts for one requirement. |
| | `GET /projects/:projectId/artifacts/:type/:id` | Fetch artifact details and connected graph neighbors. |
| **Code Review** | `POST /projects/:projectId/reviews/analyze` | Analyze source code against requirement constraints. |
| | `GET /projects/:projectId/reviews` | List recorded review findings with verification status. |
| **Assistant** | `POST /projects/:projectId/assistant` | Query project records via deterministic engine or configured LLM. |
| **GitHub** | `GET /projects/:projectId/github` | Fetch stored commits and pull requests. |
| | `POST /projects/:projectId/github/sync` | Sync commits and pull requests from GitHub REST API v3. |

</details>

## Academic Integrity and Verification Notice

> [!NOTE]
> DevIntel separates `VERIFIED` database facts from `AI SUGGESTION` outputs. No finding or impact entry is generated without attached evidence and a confidence score. Seeded GitHub commits and pull requests carry a `DEMO DATA` label. The traceability graph, change-impact engine, health score calculator, and database-backed Project Assistant run offline without an `AI_API_KEY`.

## Roadmap

* **Live CI/CD Ingestion:** Parse GitHub Actions artifacts and JUnit XML reports to update test execution statuses automatically instead of relying on API calls or seed scripts.
* **WebSocket Synchronization:** Add real-time event broadcasting so concurrent users see Kanban board and Dashboard updates without manual refreshes.
* **GitHub Webhook Receivers:** Process `push` and `pull_request` webhook events automatically instead of requiring on-demand sync via `POST /api/v1/projects/:projectId/github/sync`.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Use the templates under `.github/ISSUE_TEMPLATE/` for bug reports and feature requests, and complete `.github/pull_request_template.md` when submitting code. All pull requests targeting `main` must pass the server syntax check, `npm test` and the Vite build in `.github/workflows/ci.yml`.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for full terms.

## Acknowledgements

Built with React, Vite, Tailwind CSS, Express.js, Mongoose, Lucide React, and Axios.
