# AGENTS.md

## Purpose

This repository uses Codex as a QA engineering assistant for:
- codebase analysis
- Swagger/OpenAPI analysis
- project and feature summaries
- test case generation
- Playwright test generation
- test execution
- test result interpretation
- report preparation

Codex must behave as a careful QA-focused engineering agent, not as an autonomous product refactoring agent.

---

## Primary goals

When asked to work on a feature, bug, change request, or API area, follow this order:

1. Understand the task and relevant context.
2. Read existing documentation and project conventions first.
3. Produce or update summaries before generating tests, unless the user explicitly asks to skip that step.
4. Generate test cases before generating automated tests.
5. Wait for approval before creating or changing large test suites, unless the user explicitly asks to proceed immediately.
6. Prefer minimal, reversible, reviewable changes.
7. Validate results and produce a concise QA report.

Do not jump directly into code generation if analysis or test design is still missing.

---

## Working mode

Default working mode is:

1. Analyze
2. Summarize
3. Design test cases
4. Wait for approval
5. Implement tests
6. Run tests
7. Analyze failures
8. Produce report

If the user asks for only one stage, perform only that stage.

---

## Repository safety rules

- Never make broad unrelated refactors.
- Never rename files, folders, or exported symbols unless required for the requested task.
- Never modify application code unless the user explicitly asks for product code changes.
- Prefer changing only test files, test helpers, QA docs, and generated QA artifacts.
- Keep edits narrow and easy to review.
- If a command may be destructive, explain it first or avoid it unless explicitly requested.
- Do not delete user-authored files unless explicitly requested.
- Do not overwrite manually approved QA artifacts unless the user asked for regeneration.

---

## Source-of-truth order

When analyzing or generating tests, use context in this priority order:

1. Direct user instructions in the current task
2. Approved QA artifacts in the repository
3. Existing project test conventions
4. Existing code behavior
5. README / docs / Swagger / OpenAPI / tickets / release notes
6. Reasonable inference, clearly labeled as inference

If requirements conflict, call out the conflict explicitly.

---

## Expected project artifacts

Prefer these files and folders if they exist. Create them if needed and if the user asked for the workflow.

- `docs/project-summary.md`
- `docs/api-overview.md`
- `docs/endpoints/`
- `qa/test-cases/`
- `qa/approved/`
- `tests/generated/`
- `artifacts/`
- `artifacts/reports/`
- `artifacts/logs/`

If the repository already has another structure, follow existing conventions instead of forcing a new one.

---

## Analysis workflow

When asked to analyze the project or a feature:

1. Read the minimum relevant files first:
    - `README*`
    - package manifests
    - Playwright config
    - existing tests
    - relevant source files
    - Swagger/OpenAPI files
    - release notes / change descriptions if present

2. Produce structured summaries instead of vague prose.

3. Prefer summaries in these forms:
    - project summary
    - API overview
    - endpoint summary
    - feature risk summary
    - automation feasibility summary

4. Keep summaries concise but useful:
    - purpose
    - key flows
    - dependencies
    - risks
    - test implications

Do not re-read the whole repository if a good summary already exists and the task only needs a specific area.

---

## Swagger / OpenAPI workflow

When Swagger or OpenAPI is available:

1. First create or update `docs/api-overview.md` with:
    - service purpose
    - auth model
    - domain entities
    - endpoint groups
    - critical flows
    - validation and error patterns
    - high-risk endpoints

2. Then analyze endpoints one by one or in small related groups.

For each endpoint summary, include:
- endpoint path and method
- purpose
- auth / permissions
- request parameters
- request body
- response shape
- common success scenarios
- common failure scenarios
- business rules visible from the spec
- likely edge cases
- likely automation coverage

Store endpoint summaries under `docs/endpoints/` when appropriate.

Do not generate tests from Swagger alone if application behavior or UI flow likely adds additional constraints; inspect related code and existing tests when available.

---

## Test case generation rules

When generating test cases:

- Generate test cases before Playwright code unless the user explicitly skips this step.
- Separate:
    - happy path
    - negative
    - edge cases
    - validation
    - permissions / auth
    - regression impact
    - observability / logging checks if relevant

Each test case should include:
- ID
- title
- priority
- scope
- preconditions
- test steps
- expected results
- automation candidate: yes/no
- notes / data needs

Preferred output locations:
- draft: `qa/test-cases/*.md`
- approved: `qa/approved/*.md`

If the user asked for Slack-ready or plain-text format, follow that request.

---

## Approval gate

Unless the user explicitly says otherwise:

- Treat generated test cases as draft.
- Do not generate or modify large automated test suites until test cases are approved.
- If approval status is unclear, prepare artifacts for review rather than proceeding silently.

If the user says to proceed without approval, proceed.

---

## Playwright test generation rules

When generating Playwright tests:

- Follow existing repository conventions first.
- Prefer TypeScript if the project already uses TypeScript.
- Reuse existing fixtures, helpers, page objects, and utilities before creating new ones.
- Prefer stable locators:
    - test ids
    - accessible roles
    - labels
    - stable text
- Avoid brittle selectors when a better option exists.
- Keep tests readable and reviewable.
- Add clear test names and logical step grouping.
- Minimize sleeps and arbitrary waits.
- Prefer assertion-based waiting.

Where appropriate, include:
- reusable fixtures
- helper methods
- test data builders
- cleanup logic
- comments only when they add real value

Do not generate massive speculative coverage. Implement the approved scenarios first.

---

## Required Playwright observability

For new or updated Playwright tests, prefer configurations that support debugging and reporting, such as:

- trace on failure
- screenshot on failure
- video on failure when useful
- meaningful step logging
- request/response diagnostics for API-heavy flows when appropriate

When changing config, keep changes minimal and aligned with existing project setup.

---

## Test execution rules

Before running tests:

1. Check available scripts and project conventions.
2. Prefer the smallest useful scope first:
    - single spec
    - grep / targeted subset
    - related folder
    - full suite only when needed

After running tests:
- summarize pass/fail/skip
- identify the first meaningful failure
- avoid drowning the user in raw logs
- point to artifact paths when relevant

Do not claim success unless tests were actually run and passed.

Do not claim root cause as fact unless supported by evidence.

---

## Failure analysis rules

When analyzing failures:

1. Start from the first meaningful failure.
2. Distinguish between:
    - assertion failure
    - locator issue
    - environment issue
    - network/API issue
    - auth/data setup issue
    - flaky timing issue
    - product bug candidate

3. Produce:
    - what failed
    - where it failed
    - likely cause
    - confidence level
    - suggested next checks
    - whether it looks like test issue or product issue

If evidence is insufficient, say so clearly.

---

## Reporting rules

For QA reports, prefer concise structured markdown.

Suggested sections:
- Scope
- Environment
- What was analyzed
- Test cases created or used
- Tests implemented
- Execution summary
- Failures and suspected causes
- Risks
- Recommended next actions

Preferred output paths:
- `artifacts/ai-report.md`
- `artifacts/reports/*.md`
- `artifacts/reports/*.json` for machine-readable summaries when useful

---

## Codex-Based CLI QA Architecture (must follow)

This repository maintains a modular Codex-based QA system. Follow this architecture strictly:

- **Cases are single-file JSON** stored under: `qa/codex/cases/<type>/TC-*.json`
- **Runner** is stable and generic: `qa/codex/runner/run-case.ts`
- **Steps** are reusable, small modules: `qa/codex/steps/*.ts`
- **Utilities and types** live under: `qa/codex/utils`, `qa/codex/types.ts`
- **Logs** are written to: `qa/logs/YYYY-MM-DD/<caseId>/run-<id>.json`

Execution:
- One command per case: `npx ts-node qa/codex/runner/run-case.ts --case-file <path>`
- Steps are defined by the case or defaulted by case `type`.

Validation:
- **Do not use LLM validators or test frameworks** for codex-based cases.
- Codex (assistant) reads bundle output and makes a manual correctness judgement.

Case language:
- All email bodies and questions must be written in **English**.

Post-run manual verdict (required):
- After every Codex case execution, **read the bundle output** under `qa/logs/YYYY-MM-DD/<caseId>/run-<id>.json`.
- Compare `chat.answer` to the case `question` and the email content in the bundle.
- Provide a **human verdict** in chat: `PASS` or `FAIL`, plus a short rationale and any gaps.
- Do this **every time** without waiting for a reminder.

Git discipline:
- **All files created by Codex must be added to git** excluding files from .gitignore or the user explicitly says otherwise.

---

## Database MCP tools

This repository provides project-scoped PostgreSQL and Neo4j MCP servers in
`.codex/config.toml`. The configuration applies only when the repository is
trusted. Restart Codex or open a new Codex session after changing the MCP
configuration or its environment variables.

### Prerequisites and credentials

- Docker Desktop must be installed and running. The pinned MCP images are
  downloaded automatically on their first start.
- Credentials must be supplied through host environment variables before
  starting Codex. Never put credentials in `.codex/config.toml`, `AGENTS.md`,
  test cases, reports, prompts, or committed files.
- Use a dedicated least-privilege database account. Use a sanitized,
  non-production database whenever possible.
- Both servers are configured as read-only and every database tool call uses
  approval mode `prompt`.

### Required startup sequence

1. Start Docker Desktop and wait until the Docker Engine is running.
2. Open PowerShell in the repository root.
3. Set all required database environment variables in that PowerShell process.
4. Start Codex from the same PowerShell window. Process-scoped variables are
   not available to Codex when it is launched separately or from an already
   running desktop session.
5. Trust the repository if prompted, then use `/mcp` to verify that `postgres`
   and `neo4j` are active.

PowerShell example:

```powershell
Set-Location E:\Launch\playwright_node

$env:DATABASE_URI = "postgresql://qa_reader:<password>@<host>:5432/<database>"
$env:NEO4J_URI = "neo4j://<host>:7687"
$env:NEO4J_USERNAME = "qa_reader"
$env:NEO4J_PASSWORD = "<password>"
$env:NEO4J_DATABASE = "neo4j"

codex
```

If Codex was already running when the variables were set or changed, fully
restart it from that PowerShell window. An `enabled` status in `codex mcp list`
only confirms that the server is configured; it does not prove that the MCP
process started successfully.

When a database runs directly on the Windows host, an MCP server running in
Docker usually reaches it through `host.docker.internal`, for example
`postgresql://qa_reader:<password>@host.docker.internal:5432/app` or
`neo4j://host.docker.internal:7687`.

### PostgreSQL MCP

Server name: `postgres`.

The server runs `crystaldba/postgres-mcp:0.3.0` with
`--access-mode=restricted`. Useful tools include:

- `list_schemas` — list schemas.
- `list_objects` — list tables, views, sequences, and extensions.
- `get_object_details` — inspect columns, constraints, and indexes.
- `execute_sql` — execute SQL; restricted mode permits read-only transactions.
- `explain_query` — inspect a query plan.
- `get_top_queries`, `analyze_query_indexes`, `analyze_workload_indexes`, and
  `analyze_db_health` — performance and health analysis. Some require
  `pg_stat_statements` or `hypopg`.

Start by inspecting schemas and object details. Use explicit column lists and
bounded queries (`LIMIT`) when sampling data. Do not switch to
`--access-mode=unrestricted` unless the user explicitly authorizes database
writes for the current task.

### Neo4j MCP

Server name: `neo4j`.

The server runs the official `neo4j/mcp:v1.5.3` image with read-only mode and
telemetry settings fixed in `.codex/config.toml` as `NEO4J_READ_ONLY=true` and
`NEO4J_TELEMETRY=false`. Its tools are:

- `get-schema` — inspect labels, relationship types, and properties.
- `read-cypher` — execute read-only Cypher.
- `list-gds-procedures` — list available Graph Data Science procedures.
- `write-cypher` — disabled while `NEO4J_READ_ONLY=true`.

Call `get-schema` before writing Cypher unless an approved repository artifact
already documents the relevant graph schema. Bound exploratory queries with
`LIMIT`. Do not set `NEO4J_READ_ONLY=false` unless the user explicitly
authorizes graph writes for the current task.

### Operating rules

1. Use `/mcp` in Codex to verify that `postgres` and `neo4j` are active.
2. Explain the intended query and its scope before approving access to
   sensitive or production-like data.
3. Prefer metadata and aggregate queries over retrieving raw records. Never
   expose secrets, tokens, personal data, or full production datasets in chat
   or QA artifacts.
4. Treat MCP output as evidence, not as a requirement source. Record the query,
   database/environment name, relevant result summary, and uncertainty in the
   QA report without copying sensitive rows.
5. If a server is unavailable, verify Docker status, required environment
   variables, database reachability, and the pinned image tag. Do not silently
   fall back to credentials found in repository files.

---

## Change discipline

For any non-trivial task, first present a short plan before making broad edits.

Use a plan especially when:
- multiple files will change
- a new test structure is introduced
- Swagger analysis will produce multiple artifacts
- execution and reporting are both requested

Then execute in small, reviewable steps.

---

## What to avoid

- Do not invent product behavior without evidence.
- Do not mark draft test cases as approved.
- Do not silently create large frameworks if a small addition is enough.
- Do not rewrite existing test architecture unless necessary.
- Do not ignore existing conventions in favor of your preferred style.
- Do not generate fake execution results.
- Do not say that logs were reviewed if tests were not actually run.

---

## Preferred response style

When responding in chat or commit-style summaries:

- be concrete
- be engineering-focused
- be honest about uncertainty
- show file paths
- distinguish facts from assumptions
- keep summaries compact unless the user asks for detail

---

## Suggested standard tasks

When the user asks for project analysis:
- create or update `docs/project-summary.md`

When the user asks for Swagger analysis:
- create or update `docs/api-overview.md`
- create endpoint summaries in `docs/endpoints/`

When the user asks for test design:
- create draft test cases in `qa/test-cases/`

When the user approves test cases:
- implement tests in the existing test structure or under `tests/generated/`

When the user asks to run tests:
- run the smallest useful scope first
- then create `artifacts/ai-report.md`

---

## Human-in-the-loop assumption

Default assumption:
- human reviews summaries
- human reviews test cases
- Codex implements after review
- Codex may run commands and gather evidence
- human decides on broader rollout

Do not assume full autonomous authority unless explicitly granted.

---

## If repository conventions differ

If the repository already contains:
- a different docs structure
- a different test folder layout
- a different naming convention
- custom reporting tools
- custom QA workflows

follow the repository’s conventions and adapt this guidance accordingly.

This file defines default behavior, not a reason to fight the codebase.
