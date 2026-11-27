# Search by Name and World Central Automation Report

Date: 2026-06-08

## Scope

Implemented and executed the first read-only automation wave for:

- `/bench/name` search-by-name API smoke checks.
- World Central connector definition contract checks.
- World Central Postgres and Neo4j read-only ingestion checks.

## Environment

- Repository: `E:\Launch\playwright_node`
- API base URL: `API_BASE_URL` or fallback `https://localhost:5198`
- Known title: `SEARCH_BY_NAME_KNOWN_TITLE` or fallback `CPS Los Angeles`
- New World Central endpoints checked: `surveys`, `apartments`, `operating_hours`

## Test Artifacts Implemented

- `tests/api/search-by-name.spec.ts`
- `tests/api/world-central-contracts.spec.ts`
- `tests/api/world-central-ingestion.spec.ts`
- `src/api/repositories/NameSearchBenchRepository.ts`
- `src/db/repositories/WorldCentralRawItemRepository.ts`
- `src/neo4j/WorldCentralDataItemRepository.ts`
- `src/testing/validators/SearchByNameValidator.ts`
- `src/testing/validators/WorldCentralConnectorDefinitionValidator.ts`
- `src/testing/validators/WorldCentralIngestionValidator.ts`

## Execution Summary

Command:

```powershell
npx playwright test "tests/api/search-by-name.spec.ts" "tests/api/world-central-contracts.spec.ts" "tests/api/world-central-ingestion.spec.ts"
```

Result:

- Passed: 4
- Failed: 4

Passed:

- `SBN-API-001`: non-admin user cannot access `/bench/name`
- `WC-CONTRACT-001`: World Central connector definition is available
- `WC-CONTRACT-002`: World Central settings schema exposes v1.5 endpoint defaults
- `WC-DB-001`: World Central endpoint scopes and raw items exist in Postgres

Failed:

- `SBN-API-002`: admin empty-name validation expected `400`, got `404`
- `SBN-API-003`: admin known-title lookup expected `200`, got `404`
- `SBN-API-004`: source-filtered lookups expected `200`, got `404`
- `WC-NEO4J-001`: Neo4j is missing `surveys`, `apartments`, and `operating_hours`

## Failure Analysis

### `/bench/name` failures

What failed:

- Admin requests to `/bench/name` returned `404`.

Likely cause:

- The environment appears to have `/bench/name` unavailable, consistent with `Retrieval:RerankerTelemetry=false` or the endpoint not being exposed in the running API.

Confidence:

- Medium. The observed status is `404`, and the analyzed controller behavior documents `404` when `Retrieval:RerankerTelemetry` is false.

Next checks:

- Confirm the running LocalApi has `Retrieval:RerankerTelemetry=true`.
- Re-run `tests/api/search-by-name.spec.ts` after enabling the flag.

### Neo4j World Central failure

What failed:

- Neo4j did not contain DataItems/chunks for `surveys`, `apartments`, or `operating_hours`.

Observed current World Central Neo4j collections:

```json
[
  { "collectionId": "persons-passengers", "dataItems": 2, "chunks": 2 },
  { "collectionId": "ports", "dataItems": 2, "chunks": 143 }
]
```

Likely cause:

- New endpoint data has not been ingested into Neo4j in the current environment, or the graph contains older/stale collection ids.

Confidence:

- High for missing graph data. The Neo4j query returned no target collections.

Next checks:

- Trigger or verify World Central ingestion for `surveys`, `apartments`, and `operating_hours`.
- Confirm graph ingestion writes underscore collection ids.
- Re-run `tests/api/world-central-ingestion.spec.ts`.

## Notes

- Postgres `ops.data_scope` contains all 9 expected World Central endpoint scopes.
- Current `raw.raw_item` schema does not include `scope_id`, so endpoint-level raw-item linkage cannot be validated in this database schema.
- Full `npm run typecheck` still fails due existing unrelated errors in older files:
  - `src/testing/repositories/ChatLogRepository.ts`
  - `src/testing/validators/GeneralKnowledgeValidator.ts`
  - `tests/api/gmail_tests.spec.ts`
- An isolated TypeScript check of the newly added files passed.

## Second Wave Chat Automation

Implemented dynamic chat E2E coverage:

- `tests/api/world-central-chat-known-item.spec.ts`
- `tests/api/world-central-chat-content.spec.ts`
- `src/testing/services/WorldCentralChatCaseBuilder.ts`
- `src/testing/services/WorldCentralChatPresentationLogService.ts`
- `src/testing/validators/WorldCentralChatValidator.ts`

Coverage model:

- Selects World Central records dynamically from Neo4j by `collectionId`.
- Builds known-item and topical/content questions from selected records.
- Sends authenticated `/chat` requests with `includeAnswerLog=true`.
- Performs rule-based validation for chat status, non-empty answer, and World Central evidence in citations or answerLog.
- Runs LM Studio expected-answer judgement using the selected Neo4j record facts.
- Writes detailed markdown logs under `Results/worldCentralChat`.

Execution note:

- Initial chat spec execution was blocked by system temp space on `C:\`; rerun used `TEMP` and `TMP` redirected to workspace.
- After temp redirection, all 6 chat tests failed before chat execution because Neo4j was unavailable with `ServiceUnavailable`.
- A standalone Neo4j query through `WorldCentralDataItemRepository.getCollectionCounts()` failed with the same `ServiceUnavailable`, so this is an environment/connectivity blocker rather than a test compile issue.
