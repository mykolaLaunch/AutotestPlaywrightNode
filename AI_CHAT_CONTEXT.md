# AI Chat Test Context

Endpoint
- POST https://localhost:5199/chat
- Headers: Accept: text/plain (or application/json), Content-Type: application/json

Request payload
- `query` (string)
- `includeAnswerLog` (boolean, optional)
- `model` (string, required by API)
- `attachmentIds` (number[], optional)
- `sessionId` (number, optional)

Response body (core fields)
- `answer`: string with the assistant response
- `citations`: array of sources used (may be empty)
- `answerLog`: debug data with retrieval steps/results (optional)

API docs location
- Source of endpoint definitions: `swagger.json` in repo root.
- The saved Swagger UI page (`Swagger UI.html`) loads its spec from `/swagger/v1/swagger.json`.

Working assumptions for current automation
- All connectors are connected.
- Memory data is present and fully indexed.
- Mixed context + external knowledge cases are automated; step chaining is validated when steps are present.
- Any "latest" or time-sensitive questions are replaced with facts not newer than 2020.
- Tests follow repository-validator-test architecture:
  - Repositories handle I/O (API, DB, file reads/writes, logs).
  - Validators only check and collect errors; they should not fail immediately.
  - Tests orchestrate repository + validator calls and assert on aggregated errors.
  - Test utilities live under `src/testing` (repositories, validators, utils).
- All tests should emit detailed stdout logs describing:
  - What the test is doing (inputs, setup, actions).
  - What is being validated (expected checks and criteria).
  - Key counts/ids involved (where safe), plus error summaries before assertions.
  - These logs are used in Allure reports.
- Console capture for Allure:
  - Tests import `test`/`expect` from `tests/testLogger.ts`, which captures console output and attaches it as `console`.

Correctness checks
- Algorithm overview:
  1) Run expectations-based checks (mustContain / mustMatch / mustNotContain).
  2) If expectations pass -> test passes (LLM is NOT called).
  3) If expectations fail -> call LLM ONLY when `EVAL_LLM_URL`, `EVAL_LLM_API_KEY`, `EVAL_LLM_MODEL` are set.
  4) If LLM passes -> test passes; if LLM fails or is not configured -> test fails.
  5) Collector logs include `evaluationMode` plus pass/fail and failure reason, shown in HTML reports.

Collector logs (when `CHAT_TEST_LOG_MODE=collector`)
- Path: `test-results/chat-logs/YYYY-MM-DD/<specId>/<run-id>.json`
- Format: JSON array of log entries (not JSONL).
- Each entry includes evaluation outcome (`evaluationPassed`, `evaluationReason`) and optional `failureReason` for assertion failures.
- Logs auto-load `.env` for local/IDE runs (minimal loader in test helpers).
- Report script aggregates multiple log files per spec and deletes processed logs after generating reports.
  - Use `node scripts/generate-chat-report.js --logs test-results/chat-logs` (add `--delete false` to keep logs).
  - A daily index is generated at `test-results/reports/YYYY-MM-DD/index.html`.
- General knowledge questions should not use personal data.
  - `citations` must be empty.
  - `answerLog.retrieval.totalDataItems` and `answerLog.retrieval.totalChunks` should be 0 if present.
  - `answerLog.stepResults[*].dataItemCount`, `chunkCount`, and `dataItems` length should be 0 if present.
- Memory-based questions must use dataset facts.
  - Use `puzzle_game_dataset_summary.md` facts and NOT_PRESENT lists.
  - Tests check for expected keywords and banned features.
- Answer correctness is checked with a pluggable evaluator.
  - Default: keyword/regex matching (deterministic).
  - Optional: LLM-based evaluation using OpenAI Chat Completions via `EVAL_LLM_URL`, `EVAL_LLM_API_KEY`, `EVAL_LLM_MODEL`.
  - Evaluation order: expectations are checked first; only if they fail and LLM is configured does the LLM run.
  - See `AI_EVAL_README.md` for unified config and examples.
  - LLM endpoint must be `https://api.openai.com/v1/chat/completions`.
  - `mustMatch` supports regex entries as RegExp, string pattern, or `{ pattern, flags }`.

Evaluator config (tests vs. log reports)
- Tests (`src/testing/validators/AnswerEvaluationValidator.ts`):
  - `EVAL_LLM_URL`
  - `EVAL_LLM_API_KEY`
  - `EVAL_LLM_MODEL`
- Log reports (`scripts/evaluate-chat-logs.js`):
  - `EVAL_LLM_URL`
  - `EVAL_LLM_API_KEY`
  - `EVAL_LLM_MODEL`

Reporting tools
- `scripts/generate-chat-report.js` renders logs to HTML only (no additional evaluation).
- `scripts/evaluate-chat-logs.js` remains available for re-evaluating logs against specs if needed.

Gmail tests
- Spec: `tests/api/gmail_tests.spec.ts`
- Tags: `@gmail`, `@regression`
- Fetches Gmail message ids and checks DB coverage for:
  - `source=gmail`
  - `source_account=mykola@launchnyc.io`
- Includes dynamic ingestion test (tagged `@dynamic`) that sends a message and polls `raw.raw_item` by `external_id`.
- Env required for dynamic test:
  - `GMAIL_TEST_ADDRESS` (or `GMAIL_TEST_FROM`)
  - Optional: `GMAIL_TEST_TO` (defaults to `GMAIL_TEST_ADDRESS`)
- Cleanup requires Gmail scope: `https://www.googleapis.com/auth/gmail.modify`
- Token refresh (updates `secrets/token.json`):
  - `node scripts/google-auth-refresh.ts`
- Run Gmail spec:
  - `npx playwright test tests/api/gmail_tests.spec.ts`
- Run Gmail by tag:
  - `npx playwright test --grep "@gmail"`


Google Calendar tests
- Spec: `tests/api/google_calendar_tests.spec.ts`
- Tags: `@google-calendar`, `@regression`
- Fetches calendar event ids (defaults to `GOOGLE_CALENDAR_ID=primary`) and checks DB coverage for:
  - `source=google-calendar`
  - `source_account=mykola@launchnyc.io`
- Google Calendar repository supports:
  - `getAllEventIds(calendarId)`
  - `getAllEventIdsForAllCalendars()`
- Run Calendar spec:
  - `npx playwright test tests/api/google_calendar_tests.spec.ts`
- Run Calendar by tag:
  - `npx playwright test --grep "@google-calendar"`
- Includes dynamic ingestion test (tagged `@dynamic`) that creates a new event in UTC and polls `raw.raw_item` by `external_id`.
- Env required for dynamic test:
  - `GOOGLE_CALENDAR_ID` (optional; defaults to `primary`)
- Cleanup requires Calendar scope: `https://www.googleapis.com/auth/calendar.events`

---

Work-in-progress context (2026-03-23)
- Prepared new entity profile test set for Alex Carter (5 cases).
- Added new spec: `tests/api/chat-entity-profile.spec.ts`.
- Added new validator: `src/testing/validators/EntityProfileValidator.ts`.
- Added new test cases: `testCases/chat-entity-profile.json`.
- Extended repository to load entity profile cases: `src/testing/repositories/TestCaseRepository.ts`.
- Note: content from `alex_carter_summary.md` is NOT injected into queries (to ensure entity_profile retrieval is exercised). If needed, add optional injection.
 
Work-in-progress context (2026-03-24)
- Slack system cleanup now deletes only bot messages in the test channel (via `SlackRepository.deleteAllMessages` with `botOnly: true`) and includes retry on 429.
- Gmail ingestion order check updated: newer `created_utc` should correspond to smaller `id` (id should not increase as created_utc increases).
- Allure console capture updated to attach `console`, `console_stdout`, `console_stderr`. To surface stdout in Allure, console output is written through `process.stdout/stderr`.

Google Drive tests
- Spec: `tests/api/google_drive_tests.spec.ts`
- Tags: `@google-drive`, `@regression`
- Fetches Drive file ids and checks DB coverage for:
  - `source=google-drive`
  - `source_account=me`
- Run Drive spec:
  - `npx playwright test tests/api/google_drive_tests.spec.ts`
- Run Drive by tag:
  - `npx playwright test --grep "@google-drive"`

Slack tests
- Spec: `tests/api/slack_tests.spec.ts`
- Tags: `@slack`, `@regression`
- Fetches Slack messages from the test channel and checks DB coverage for:
  - `source=slack`
  - `source_account=T08EH9GDV`
  - `external_id` derived from message details:
  - Bot messages: `${channelId}-${thread_ts}`
  - Non-bot messages: `client_msg_id`
  - Ignores `subtype=channel_join`
- Also checks ingestion order:
  - DB-only: for `source=slack`, newer `created_utc` rows must have smaller `id` than older rows.
- Env required:
  - `SLACK_TEST_CHANNEL_ID`
  - `SLACK_BOT_USER_ACCESS_TOKEN` (or `SLACK_ACCESS_TOKEN`)
- Run Slack spec:
  - `npx playwright test tests/api/slack_tests.spec.ts`
- Run Slack by tag:
  - `npx playwright test --grep "@slack"`
- Includes dynamic ingestion test (tagged `@dynamic`) that sends a message and polls `raw.raw_item` by `external_thread`.
- Env required for dynamic test:
  - `SLACK_TEST_CHANNEL_ID`
  - `SLACK_BOT_USER_ACCESS_TOKEN` (or `SLACK_ACCESS_TOKEN`)
- Cleanup requires Slack scope: `chat:write` (and the bot must be the message author).

Local files tests
- Spec: `tests/api/local_files_tests.spec.ts`
- Tags: `@local-files`, `@regression`
- Validates file-system raw items against the local file tree schema:
  - `source=file-system`
- Run local files spec:
  - `npx playwright test tests/api/local_files_tests.spec.ts`
- Run local files by tag:
  - `npx playwright test --grep "@local-files"`
- Includes dynamic ingestion test (tagged `@dynamic`) that creates a new `.txt` file and polls `raw.raw_item` by `external_id`.

Regression tag (all sources)
- Run all regression-tagged tests:
  - `npx playwright test --grep "@regression"`

System cleanup
- Command: `npm run cleanup:system`
- Clears Postgres tables (`raw.raw_version`, `raw.raw_item`, `chat."session"`) and all Neo4j nodes.
- Env required:
  - Postgres: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
  - Neo4j: `NEO4J_LOGIN`, `NEO4J_PASSWORD`, `NEO4J_DATABASE` (optional `NEO4J_URI`, default `bolt://localhost:7687`)

Test case mapping
External general knowledge (single-step)
- `TC-EXT-002`: "What is the capital of Japan?"
- `TC-EXT-003`: "Who was the president of France in 2010?"
- `TC-EXT-005`: "What is the speed of light?"
- `TC-EXT-010`: "What causes earthquakes?"
- `TC-EXT-011`: "When did World War II end?"
- `TC-EXT-012`: "What is the difference between Java and JavaScript?"
- `TC-EXT-015`: "What was the population of Germany in 2010?"
- `TC-EXT-019`: "What is the boiling point of water?"
- `TC-EXT-020`: "What is 2 + 2?"
- `TC-EXT-021`: "Who wrote Hamlet?"
- `TC-EXT-022`: "What is the tallest building in the world?"
- `TC-EXT-023`: "What is gravity?"
- `TC-EXT-025`: "What is the speed of sound?"

Memory fact checks (single-step, dataset-backed)
- `TC-MEM-001`: Daily rewards facts (7 days, day 7 rare chest).
- `TC-MEM-002`: Monetization facts (rewarded + interstitial ads; no subscription/battle pass).

Mixed context + external knowledge (multi-step)
- `TC-MIX-001`: Monetization (dataset) + interstitial ads definition (external).
- `TC-MIX-002`: Day 7 reward (dataset) + Hamlet author (external).
- `TC-MIX-003`: Boiling point (external) + total levels (dataset).
- `TC-MIX-004`: Speed of sound (external) + soft launch region (dataset).
