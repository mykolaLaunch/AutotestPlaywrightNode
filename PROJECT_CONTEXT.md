# Project Context

## Purpose
This repository contains Playwright API tests that validate:
- API endpoints (`/admin/instances`, `/chat`)
- Data consistency between database records and file system source data
- Retrieval/citation source usage in chat responses

## Stack
- TypeScript
- Playwright (`@playwright/test`)
- PostgreSQL (`pg`)
- Neo4j (`neo4j-driver`)

## Main Flow in `tests/api/admin-instances.spec.ts`
1. `Chat Test`
- Calls `GET /admin/instances`
- Validates instance schema via `AdminInstancesValidator`
- Sends chat request to `POST /chat`
- Verifies that response uses `gmail` source and expected `externalIds`

2. `File tree db source test`
- Loads DB records for source `file-system`
- Builds file map from `TestFilesDirectory`
- Compares DB and filesystem via `FileSystemValidator`
- Asserts `errors === 0`

## Important Notes
- `session` and `externalIds` in the chat test are temporary values and should stay unchanged for now.
- The project uses `API_BASE_URL` (default `https://localhost:5199`).
- DB access expects env vars: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
- Neo4j access expects env vars: `NEO4J_LOGIN`, `NEO4J_PASSWORD`, `NEO4J_DATABASE` (optional `NEO4J_URI`, default `bolt://localhost:7687`).
- System cleanup command: `npm run cleanup:system` (clears Postgres + Neo4j before tests).
- All new tests must include a detailed description document with the same structure as
  `testDescriptions/google_drive_tests/coverage_without_config_based.md`, and any test
  changes must be reflected in the corresponding description. This is mandatory.
- Slack tests:
  - Spec: `tests/api/slack_tests.spec.ts`
  - Validates `raw.raw_item` coverage for `source=slack`, `source_account=T08EH9GDV`, using `external_thread`.
  - Validates ingestion order: as Slack `thread_ts` increases, `created_utc` should not decrease (adjacent-pair chain).
  - Requires `SLACK_TEST_CHANNEL_ID` and `SLACK_BOT_USER_ACCESS_TOKEN` (or `SLACK_ACCESS_TOKEN`).

## Current Decisions (March 2, 2026)
- `AdminInstances` calls in the chat test are intentionally scaffold-like, but now have explicit validation/assertions to confirm they are used.
- File-system test now explicitly fails when validator returns any errors.
- Corrupted text encoding in touched files was normalized.
- Google Calendar order test now uses Calendar API `updated` timestamps (from `events.list` with `singleEvents=true`) matched to DB `external_id`, and validates that newer updates correspond to smaller DB ids.
