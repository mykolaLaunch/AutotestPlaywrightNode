Project context snapshot (2026-02-27)
====================================

Recent work and state
- Added API layer: BaseApiRepository, AdminInstancesRepository (getPreparedJson), ChatRepository (POST /chat), RawItemRepository (DB).
- Validators: AdminInstancesValidator with checkConnectorItems (logs mismatches, counts errors, handles missing connector); ChatValidator for chat responses (logs answer, citations, retrieval chunks, sessionId).
- Models: adminInstances, chat.
- DB: DBTool (pg Client per query; loads .env if env vars missing; requires DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME). Each query opens/closes connection in selectAction/nonSelectAction.
- Dependencies: package.json lists pg ^8.12.0 (npm install previously failed offline; package-lock not updated).
- Sample chat response saved as response_1772205157441.json for validator reference.

Pending / caveats
- Ensure pg dependency installed (npm install) when network/cache available.
- DBTool requires .env in repo root with DB_HOST/PORT/USER/PASSWORD/NAME; throws error otherwise.

Project context snapshot (2026-03-21)
====================================

Conversation summary
- User requested a DB-only ingestion order test for local files, aligned with Calendar/Drive logic (updated_utc vs id).
- User requested tagging conventions:
  - @order-test for ingestion order tests
  - @new-object-load for tests that create new objects (email/file/event/etc.)
  - @check-duplicates for duplicate checks
- User requested updating CONSOLE_COMMANDS.md to include commands for new tags.

Changes made
- Added FileSystem ingestion order validator:
  - New file `src/testing/validators/FileSystemExternalIdValidator.ts` with updated_utc/id parsing and order validation.
- Added Local Files ingestion order test (DB-only, updated_utc vs id):
  - `tests/api/local_files_tests.spec.ts` new test "Local files ingestion order by updated_utc vs id".
- Added tags to relevant tests:
  - @order-test: Gmail, Slack, Calendar, Drive, Local Files ingestion order tests.
  - @check-duplicates: Gmail, Slack, Calendar, Local Files duplicates tests.
  - @new-object-load: dynamic tests for Gmail/Slack/Calendar/Local Files.
- Updated `CONSOLE_COMMANDS.md` with commands:
  - `npx playwright test --grep "@order-test"`
  - `npx playwright test --grep "@new-object-load"`
  - `npx playwright test --grep "@check-duplicates"`
