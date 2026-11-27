# Playwright API and DB Automation Guide - 2026-06-08

## Purpose

This document explains how to automate the 2026-06-03 functionality in the existing Playwright project:

```text
E:\Launch\playwright_node
```

Test files live in:

```text
E:\Launch\playwright_node\tests
```

The requested automation focus is:

- Playwright tests with API requests.
- Validation in both databases:
  - Postgres.
  - Neo4j.

## Existing Automation Project Capabilities

The project already has the required foundation.

## Existing Dependencies

From `E:\Launch\playwright_node\package.json`:

```json
{
  "dependencies": {
    "neo4j-driver": "^5.28.0",
    "pg": "^8.19.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.54.2",
    "typescript": "^5.8.2"
  }
}
```

This means no new DB driver dependency is required for Postgres or Neo4j checks.

## Existing Config

Playwright config:

```text
E:\Launch\playwright_node\playwright.config.ts
```

Important default:

```ts
baseURL: process.env.API_BASE_URL ?? 'https://localhost:5198'
```

Some current tests override API base URL manually to `https://localhost:5199`. New tests should avoid hard-coding ports where possible and should use `process.env.API_BASE_URL`.

## Existing DB Helpers

Postgres:

```text
E:\Launch\playwright_node\src\db\DBTool.ts
E:\Launch\playwright_node\src\db\repositories\RawItemRepository.ts
```

Neo4j:

```text
E:\Launch\playwright_node\src\neo4j\Neo4jTool.ts
E:\Launch\playwright_node\src\neo4j\Neo4jDataItemRepository.ts
```

These helpers already load DB config from `.env`.

Required `.env` values:

```text
API_BASE_URL=https://localhost:5198

DB_HOST=...
DB_PORT=...
DB_USER=...
DB_PASSWORD=...
DB_NAME=...

NEO4J_URI=bolt://localhost:7687
NEO4J_LOGIN=...
NEO4J_PASSWORD=...
NEO4J_DATABASE=...
```

Existing auth helper:

```text
E:\Launch\playwright_node\src\testing\repositories\AuthenticatedChatRepository.ts
```

Existing examples to copy patterns from:

| Existing file | Useful pattern |
|---|---|
| `tests/api/admin-health-connectors.spec.ts` | API contract test style. |
| `tests/api/chat-cps-los-angeles-authenticated.spec.ts` | Authenticated chat with `includeAnswerLog`. |
| `tests/api/slack_tests.spec.ts` | Neo4j source/account coverage, duplicates, polling. |
| `src/db/repositories/RawItemRepository.ts` | Postgres raw item query style. |
| `src/neo4j/Neo4jDataItemRepository.ts` | Neo4j DataItem query style. |

## Recommended Test Files

Create these files:

```text
E:\Launch\playwright_node\tests\api\search-by-name.spec.ts
E:\Launch\playwright_node\tests\api\world-central-contracts.spec.ts
E:\Launch\playwright_node\tests\api\world-central-ingestion.spec.ts
E:\Launch\playwright_node\tests\api\world-central-search.spec.ts
```

Recommended supporting files:

```text
E:\Launch\playwright_node\src\api\repositories\NameSearchBenchRepository.ts
E:\Launch\playwright_node\src\testing\validators\SearchByNameValidator.ts
E:\Launch\playwright_node\src\db\repositories\WorldCentralRawItemRepository.ts
E:\Launch\playwright_node\src\neo4j\WorldCentralDataItemRepository.ts
E:\Launch\playwright_node\src\testing\validators\WorldCentralValidator.ts
```

## Recommended Tags

Use tags so suites can run independently:

| Tag | Meaning |
|---|---|
| `@api` | API-level tests. |
| `@db` | Any DB validation. |
| `@postgres` | Postgres-specific checks. |
| `@neo4j` | Neo4j-specific checks. |
| `@search-by-name` | New name lookup feature. |
| `@world-central` | World Central connector checks. |
| `@smoke` | Minimal smoke. |
| `@ingestion` | Sync/ingestion checks. |
| `@slow` | Polling or connector sync tests. |

Example:

```ts
test.describe('Search by name bench API', { tag: ['@api', '@search-by-name', '@smoke'] }, () => {
  // tests
});
```

## Suite 1: Search by Name API

## File

```text
tests/api/search-by-name.spec.ts
```

## Primary Goal

Verify deterministic title-only lookup without relying on LLM routing.

## API Under Test

```http
POST /bench/name
```

## Precondition

`Retrieval:RerankerTelemetry=true`.

If the environment intentionally has this flag disabled, keep one test that expects `404`, but skip positive `/bench/name` tests.

## Repository Class

Create:

```text
src/api/repositories/NameSearchBenchRepository.ts
```

Recommended shape:

```ts
import { APIRequestContext, APIResponse } from '@playwright/test';

export type NameSearchBenchRequest = {
  name: string;
  limit?: number;
  sources?: string[] | null;
  dataItemTypes?: string[] | null;
  fromUtc?: string | null;
  toUtc?: string | null;
};

export type NameSearchBenchMatch = {
  rank: number;
  dataItemId: string;
  title: string | null;
  source: string;
  dataItemType: string;
  coverage: number;
  score: number;
  isApproximate: boolean;
  createdAtUtc: string;
};

export type NameSearchBenchResponse = {
  count: number;
  elapsedMs: number;
  matches: NameSearchBenchMatch[];
};

export class NameSearchBenchRepository {
  constructor(
    private readonly request: APIRequestContext,
    private readonly apiBaseUrl: string
  ) {}

  public async postRaw(payload: NameSearchBenchRequest): Promise<APIResponse> {
    return this.request.post(`${this.apiBaseUrl}/bench/name`, {
      data: payload,
      headers: { accept: 'application/json' }
    });
  }

  public async parse(response: APIResponse): Promise<{ body: NameSearchBenchResponse | null; errors: string[] }> {
    const errors: string[] = [];
    try {
      return { body: (await response.json()) as NameSearchBenchResponse, errors };
    } catch (error) {
      errors.push(`Failed to parse /bench/name response: ${String(error)}`);
      return { body: null, errors };
    }
  }
}
```

If authenticated admin requests require bearer tokens, follow the existing auth-token pattern from `AuthenticatedChatRepository` or add an authenticated version of this repository.

## Validator Class

Create:

```text
src/testing/validators/SearchByNameValidator.ts
```

Recommended checks:

```ts
export class SearchByNameValidator {
  public validateStatus(status: number): string[] {
    return status === 200 ? [] : [`Expected status 200, got ${status}.`];
  }

  public validateHasMatches(body: { count: number; matches: unknown[] } | null): string[] {
    if (!body) return ['Response body is null.'];
    if (body.count <= 0) return [`Expected count > 0, got ${body.count}.`];
    if (!Array.isArray(body.matches) || body.matches.length === 0) return ['Expected non-empty matches array.'];
    return [];
  }

  public validateTopTitleContains(
    body: { matches: Array<{ title: string | null }> } | null,
    requiredTerms: string[]
  ): string[] {
    if (!body?.matches?.[0]) return ['Top match is missing.'];
    const title = (body.matches[0].title ?? '').toLowerCase();
    return requiredTerms
      .filter((term) => !title.includes(term.toLowerCase()))
      .map((term) => `Top title "${body.matches[0].title}" does not contain term "${term}".`);
  }

  public validateCoverage(
    body: { matches: Array<{ coverage: number }> } | null,
    minCoverage: number
  ): string[] {
    if (!body?.matches?.[0]) return ['Top match is missing.'];
    return body.matches[0].coverage >= minCoverage
      ? []
      : [`Expected top coverage >= ${minCoverage}, got ${body.matches[0].coverage}.`];
  }
}
```

## Test Cases

### SBN-API-001: Bench endpoint is gated by telemetry

Run only in environment where `RerankerTelemetry=false`.

Expected:

- `POST /bench/name` returns `404`.

Reason:

- Confirms benchmark endpoint is not exposed unless explicitly enabled.

### SBN-API-002: Empty name returns validation error

Request:

```json
{
  "name": "",
  "limit": 5
}
```

Expected:

- Status `400`.
- Response contains `name is required`.

### SBN-API-003: Exact known title returns rank 1

Request:

```json
{
  "name": "CPS Los Angeles",
  "limit": 5,
  "sources": null,
  "dataItemTypes": null,
  "fromUtc": null,
  "toUtc": null
}
```

Expected:

- Status `200`.
- `count > 0`.
- `matches[0].rank === 1`.
- `matches[0].title` contains `CPS` and `Los Angeles`.
- `matches[0].coverage >= 0.75`.
- `matches[0].isApproximate === false`.

### SBN-API-004: Limit is respected

Request:

```json
{
  "name": "Los Angeles",
  "limit": 1
}
```

Expected:

- Status `200`.
- `matches.length <= 1`.

### SBN-API-005: Source filter is respected

Request:

```json
{
  "name": "CPS Los Angeles",
  "limit": 5,
  "sources": ["file-system"]
}
```

Expected:

- All returned matches have `source === "file-system"`.

Negative variant:

```json
{
  "name": "CPS Los Angeles",
  "limit": 5,
  "sources": ["world-central"]
}
```

Expected:

- Either no matches, or all matches are from `world-central`.
- File-system result must not leak into `world-central` filter.

### SBN-API-006: Loose match is marked approximate

Use a query with extra or missing terms where exact coverage is unlikely.

Expected:

- If strict matches are absent and loose matches exist, `isApproximate === true`.
- If no loose matches exist, `count === 0`.

This test is environment-sensitive and should be tagged `@non-deterministic` or use controlled test data.

## Suite 2: Search by Name Chat Behavior

## File

Can be in:

```text
tests/api/search-by-name.spec.ts
```

or a separate file:

```text
tests/api/search-by-name-chat.spec.ts
```

## Primary Goal

Validate that chat behavior benefits from title lookup while topical search still works.

## API Under Test

```http
POST /chat
```

Use authenticated repository if the environment requires auth:

```text
src/testing/repositories/AuthenticatedChatRepository.ts
```

## Test Cases

### SBN-CHAT-001: Known-item prompt cites expected document

Request:

```json
{
  "query": "Find the CPS Los Angeles workbook",
  "model": "string",
  "includeAnswerLog": true
}
```

Expected:

- Status `200`.
- Answer mentions/found expected file.
- Citation title contains expected title or filename.
- `answerLog` exists.

Optional if tool traces are available:

- `answerLog` contains a search-agent step with `toolName = "search_by_name"`.

### SBN-CHAT-002: Topical prompt still answers by content

Request:

```json
{
  "query": "What does the CPS Los Angeles workbook say about the schedule?",
  "model": "string",
  "includeAnswerLog": true
}
```

Expected:

- Status `200`.
- Answer contains factual content from the workbook.
- Citation points to relevant content.
- Response is not just a list of candidate records.

Optional if tool traces are available:

- Normal `search` is used.

### SBN-CHAT-003: Missing known item returns graceful unavailable answer

Request:

```json
{
  "query": "Find the document named PW-NONEXISTENT-SEARCH-BY-NAME-12345",
  "model": "string",
  "includeAnswerLog": true
}
```

Expected:

- Status `200`.
- Answer says the document could not be found.
- No unrelated citation is returned.

## Suite 3: World Central Connector Contracts

## File

```text
tests/api/world-central-contracts.spec.ts
```

## Primary Goal

Validate that API connector definitions expose the v1.5 World Central settings and endpoint catalog.

## API Under Test

```http
GET /admin/connectors/definitions
```

Existing repository:

```text
src/api/repositories/AdminConnectorsRepository.ts
```

## Test Cases

### WC-CONTRACT-001: World Central definition exists

Expected:

- Connector id `world-central` exists.
- Display name is `World Central` or connector metadata equivalent.

### WC-CONTRACT-002: Endpoint setting exists

Expected:

- Settings schema has property `endpoints`.
- Type is `array`.
- `items.type` is `string`.
- `minItems` is `0`.

### WC-CONTRACT-003: Default endpoint list is complete

Expected default values:

```ts
const expectedEndpoints = [
  'ports',
  'ports_visits',
  'events',
  'logbooks',
  'surveys',
  'apartments',
  'persons_residents',
  'persons_passengers',
  'operating_hours'
];
```

Assert:

- Every expected endpoint is present in default.
- New endpoints are present:
  - `surveys`
  - `apartments`
  - `operating_hours`
- Existing endpoints are still present.
- No stale required hyphenated ids are used by the current definition.

### WC-CONTRACT-004: Fallback options are complete

Expected fallback options:

- Label `Surveys`, value `surveys`.
- Label `Apartments`, value `apartments`.
- Label `Operating Hours`, value `operating_hours`.
- Existing options still present.

### WC-CONTRACT-005: Dynamic endpoint datasource is configured

Expected:

- `x-ui.widget` is `multiselect`.
- `x-ui.dataSource.endpoint` includes:

```text
/admin/instances/{instanceId}/call/GetEndpoints
```

## Suite 4: World Central Ingestion With Postgres and Neo4j

## File

```text
tests/api/world-central-ingestion.spec.ts
```

## Primary Goal

Verify that selected World Central endpoints sync into both databases and produce searchable graph chunks.

## Preconditions

The environment must provide one of:

1. A stable World Central test API with known data.
2. A mocked World Central API controlled by tests.
3. Existing seeded World Central data in Postgres and Neo4j.

For full ingestion automation, tests need a way to:

- Create/update a World Central connector instance.
- Set `endpoints`.
- Trigger rescan/sync.
- Poll until data appears.

If connector instance APIs are unstable or unavailable, split this suite into:

- Contract tests that can run always.
- DB verification tests that run against pre-seeded data.

## Recommended Postgres Repository

Create:

```text
src\db\repositories\WorldCentralRawItemRepository.ts
```

Recommended methods:

```ts
import { DBTool } from '../DBTool';

export type WorldCentralScopeRow = {
  id: number;
  instance_id: number | null;
  scope_type: string;
  scope_external_id: string;
  name: string | null;
  is_removed: boolean | null;
};

export type WorldCentralRawItemRow = {
  id: number;
  tenant_id: string | null;
  source: string;
  source_account: string;
  external_id: string;
  instance_id: number | null;
  scope_id: number | null;
  created_utc: string | null;
  updated_utc: string | null;
};

export class WorldCentralRawItemRepository extends DBTool {
  public async getEndpointScopes(): Promise<WorldCentralScopeRow[]> {
    return this.selectAction<WorldCentralScopeRow>(`
      SELECT id, instance_id, scope_type, scope_external_id, name, is_removed
      FROM ops.data_scope
      WHERE scope_type = 'worldcentral_endpoint'
      ORDER BY scope_external_id
    `);
  }

  public async getRawItems(limit = 100): Promise<WorldCentralRawItemRow[]> {
    const safeLimit = Math.max(1, Math.floor(limit));
    return this.selectAction<WorldCentralRawItemRow>(`
      SELECT id, tenant_id, source, source_account, external_id, instance_id, scope_id, created_utc, updated_utc
      FROM raw.raw_item
      WHERE source = 'world-central'
      ORDER BY created_utc DESC
      LIMIT ${safeLimit}
    `);
  }

  public async getRawItemsByScopeExternalId(scopeExternalId: string, limit = 100): Promise<WorldCentralRawItemRow[]> {
    const safeScope = scopeExternalId.replace(/'/g, "''");
    const safeLimit = Math.max(1, Math.floor(limit));
    return this.selectAction<WorldCentralRawItemRow>(`
      SELECT ri.id, ri.tenant_id, ri.source, ri.source_account, ri.external_id, ri.instance_id, ri.scope_id, ri.created_utc, ri.updated_utc
      FROM raw.raw_item ri
      JOIN ops.data_scope ds ON ds.id = ri.scope_id
      WHERE ri.source = 'world-central'
        AND ds.scope_type = 'worldcentral_endpoint'
        AND ds.scope_external_id = '${safeScope}'
      ORDER BY ri.created_utc DESC
      LIMIT ${safeLimit}
    `);
  }

  public async getDuplicateExternalIds(): Promise<Array<{ external_id: string; count: number }>> {
    return this.selectAction<Array<{ external_id: string; count: number }>[number]>(`
      SELECT external_id, count(*)::int AS count
      FROM raw.raw_item
      WHERE source = 'world-central'
        AND external_id IS NOT NULL
        AND trim(external_id) <> ''
      GROUP BY external_id
      HAVING count(*) > 1
      ORDER BY count DESC, external_id ASC
    `);
  }
}
```

Adjust column names if the target DB schema differs.

## Recommended Neo4j Repository

Create:

```text
src\neo4j\WorldCentralDataItemRepository.ts
```

Recommended methods:

```ts
import { Neo4jTool } from './Neo4jTool';

export type WorldCentralCollectionCount = {
  collectionId: string | null;
  dataItems: number;
  chunks: number;
};

export type WorldCentralChunkSample = {
  externalId: string | null;
  collectionId: string | null;
  titleSearch: string | null;
  chunkText: string | null;
  rawVersionId: number | null;
};

export class WorldCentralDataItemRepository extends Neo4jTool {
  public async getCollectionCounts(): Promise<WorldCentralCollectionCount[]> {
    return this.withSession(async (session) => {
      const result = await session.run(`
        MATCH (d:DataItem)
        WHERE d.source = 'world-central'
        OPTIONAL MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
        RETURN d.collectionId AS collectionId, count(DISTINCT d) AS dataItems, count(DISTINCT c) AS chunks
        ORDER BY collectionId
      `);

      return result.records.map((record) => ({
        collectionId: record.get('collectionId'),
        dataItems: this.toSafeNumber(record.get('dataItems')) ?? 0,
        chunks: this.toSafeNumber(record.get('chunks')) ?? 0
      }));
    });
  }

  public async getChunkSamples(collectionId: string, limit = 20): Promise<WorldCentralChunkSample[]> {
    return this.withSession(async (session) => {
      const result = await session.run(
        `
        MATCH (d:DataItem)-[h:HAS_CHUNK]->(c:Chunk)
        WHERE d.source = 'world-central'
          AND d.collectionId = $collectionId
        RETURN
          d.externalId AS externalId,
          d.collectionId AS collectionId,
          d.titleSearch AS titleSearch,
          c.text AS chunkText,
          d.rawVersionId AS rawVersionId
        ORDER BY d.createdAtUtc DESC, h.i ASC
        LIMIT toInteger($limit)
        `,
        { collectionId, limit: Math.max(1, Math.floor(limit)) }
      );

      return result.records.map((record) => ({
        externalId: record.get('externalId'),
        collectionId: record.get('collectionId'),
        titleSearch: record.get('titleSearch'),
        chunkText: record.get('chunkText'),
        rawVersionId: this.toSafeNumber(record.get('rawVersionId'))
      }));
    });
  }

  public async getDuplicateExternalIds(): Promise<Array<{ externalId: string; count: number }>> {
    return this.withSession(async (session) => {
      const result = await session.run(`
        MATCH (d:DataItem)
        WHERE d.source = 'world-central'
          AND d.externalId IS NOT NULL
          AND trim(toString(d.externalId)) <> ''
        WITH toString(d.externalId) AS externalId, count(*) AS cnt
        WHERE cnt > 1
        RETURN externalId, cnt
        ORDER BY cnt DESC, externalId ASC
      `);

      return result.records.map((record) => ({
        externalId: record.get('externalId'),
        count: this.toSafeNumber(record.get('cnt')) ?? 0
      }));
    });
  }
}
```

## Test Cases

### WC-INGEST-001: Endpoint scopes exist

Steps:

1. Query `ops.data_scope`.
2. Assert expected selected endpoints exist.

Expected:

- `scope_type = 'worldcentral_endpoint'`.
- `scope_external_id` equals selected endpoint ids.
- For full config, all endpoint ids are present:

```ts
[
  'ports',
  'ports_visits',
  'events',
  'logbooks',
  'surveys',
  'apartments',
  'persons_residents',
  'persons_passengers',
  'operating_hours'
]
```

### WC-INGEST-002: Raw items exist for new endpoints

For each endpoint in:

```ts
['surveys', 'apartments', 'operating_hours']
```

Assert:

- Postgres query by scope returns rows, or seeded data exists for that endpoint.
- `source === 'world-central'`.
- `external_id` is non-empty.
- `scope_id` is non-null when joined through `ops.data_scope`.

### WC-INGEST-003: Neo4j DataItems exist for new endpoints

For each endpoint in:

```ts
['surveys', 'apartments', 'operating_hours']
```

Assert:

- `DataItem` count > 0.
- Chunk count > 0.
- Sample chunk text is non-empty.
- `titleSearch` is non-empty for records with readable title.

### WC-INGEST-004: Parser markdown markers are present

Expected markers:

```ts
const expectedMarkersByEndpoint = {
  surveys: ['## Survey'],
  apartments: ['## Apartment'],
  operating_hours: ['Title', 'Status']
};
```

Optional markers for operating hours if source data contains sections:

```ts
['Dining Venues', 'Opening Hours', 'Bars & Lounges']
```

Assert:

- At least one chunk sample for the endpoint contains the required marker.

### WC-INGEST-005: No duplicate external ids in Neo4j

Query duplicates for `source = 'world-central'`.

Expected:

- Duplicate list is empty.

If the provider can legitimately reuse `external_id` across endpoint categories, refine the duplicate key to:

```text
source + sourceAccount + collectionId + externalId
```

### WC-INGEST-006: No duplicate raw items in Postgres

Expected:

- No duplicates for the unique identity:

```text
tenant_id + source + source_account + external_id
```

If endpoint identity is part of raw identity in the environment, include `scope_id`.

### WC-INGEST-007: Repeated sync is idempotent

If automation can trigger sync:

1. Record counts for selected endpoints in Postgres and Neo4j.
2. Trigger sync.
3. Poll until sync finishes.
4. Record counts again.
5. Trigger second sync with no source-data changes.
6. Record counts again.

Expected:

- Counts do not unexpectedly double.
- Duplicate queries remain empty.
- Existing records may get new versions only if source data changed.

## Suite 5: World Central Search

## File

```text
tests/api/world-central-search.spec.ts
```

## Primary Goal

Verify that World Central data is not only ingested but retrievable.

## Test Cases

### WC-SEARCH-001: `search_by_name` finds Survey by title

Precondition:

- Select one survey title from Neo4j chunk text or `titleSearch`.

Request:

```json
{
  "name": "<SurveyName>",
  "limit": 5,
  "sources": ["world-central"],
  "dataItemTypes": null,
  "fromUtc": null,
  "toUtc": null
}
```

Expected:

- Status `200`.
- First match source is `world-central`.
- First title contains survey name terms.
- `isApproximate=false` for clear title.

### WC-SEARCH-002: `search_by_name` finds Apartment by number

Request:

```json
{
  "name": "Apartment <Number>",
  "limit": 5,
  "sources": ["world-central"]
}
```

Expected:

- Status `200`.
- First match source is `world-central`.
- Title contains apartment number.

### WC-SEARCH-003: `search_by_name` finds Operating Hours by title

Request:

```json
{
  "name": "<OperatingHoursTitle>",
  "limit": 5,
  "sources": ["world-central"]
}
```

Expected:

- Status `200`.
- First match source is `world-central`.
- Title contains expected operating-hours title terms.

### WC-SEARCH-004: Chat answers content question from World Central

Request examples:

```json
{
  "query": "What is the status of the survey named <SurveyName>?",
  "model": "string",
  "includeAnswerLog": true
}
```

```json
{
  "query": "What deck and occupancy are listed for Apartment <Number>?",
  "model": "string",
  "includeAnswerLog": true
}
```

```json
{
  "query": "What dining venue hours are listed in <OperatingHoursTitle>?",
  "model": "string",
  "includeAnswerLog": true
}
```

Expected:

- Status `200`.
- Answer contains expected facts from chunk text.
- Citations include World Central record.
- Citation title/source corresponds to selected record.

## Access-Control Automation

Automate this only if the environment has two stable test users or roles with different connector access.

## Test Cases

### ACL-001: User with access can find record by name

Expected:

- User A can find restricted record through `/bench/name` or chat.

### ACL-002: User without access cannot find record by name

Expected:

- User B cannot find the restricted record.
- No citation or candidate leaks title/body.

### ACL-003: Invalid read handle is rejected

If direct tool calls are not exposed, this may not be possible through public API.

Expected behavior:

- Guessed handle such as `r999` cannot read a record.
- Cross-request handle reuse fails.

## Data Selection Strategy

Avoid hard-coded titles when possible. Make tests discover reference records from Neo4j first.

Recommended helper flow:

1. Query Neo4j for one item per endpoint with chunks.
2. Extract expected title from:
   - `d.titleSearch`, if usable.
   - first markdown header in `c.text`, if titleSearch is normalized too heavily.
3. Use that title in `/bench/name`.
4. Use a unique field/value from `c.text` as expected fact for chat validation.

Example Neo4j query for selecting records:

```cypher
MATCH (d:DataItem)-[h:HAS_CHUNK]->(c:Chunk)
WHERE d.source = 'world-central'
  AND d.collectionId = $collectionId
  AND c.text IS NOT NULL
WITH d, h, c
ORDER BY d.createdAtUtc DESC, h.i ASC
RETURN
  d.externalId AS externalId,
  d.collectionId AS collectionId,
  d.titleSearch AS titleSearch,
  c.text AS text
LIMIT 10
```

## Recommended Assertions by Layer

## API Layer

Assert:

- Status code.
- Response is parseable.
- Required fields exist.
- Auth boundary is respected.
- Feature flags produce expected availability.

## Postgres Layer

Assert:

- Endpoint scopes exist.
- Raw items exist.
- Source identity is correct.
- External ids are not blank.
- Scope id is attached to selected endpoint.
- Duplicates are absent.

## Neo4j Layer

Assert:

- DataItems exist.
- Chunks exist.
- `collectionId` is correct.
- `titleSearch` exists where expected.
- Chunk text contains parser markers.
- No duplicate external ids.

## Chat/Retrieval Layer

Assert:

- Chat returns `200`.
- Answer is not empty.
- Citations are present when source content is used.
- Cited title/source matches expected record.
- Known-item prompts find the expected record.
- Topical prompts answer from body content.

## Suggested Test Execution Commands

From:

```text
E:\Launch\playwright_node
```

Run typecheck:

```powershell
npm run typecheck
```

Run search-by-name tests:

```powershell
npx playwright test tests/api/search-by-name.spec.ts --grep @search-by-name
```

Run World Central contract tests:

```powershell
npx playwright test tests/api/world-central-contracts.spec.ts --grep @world-central
```

Run World Central DB tests:

```powershell
npx playwright test tests/api/world-central-ingestion.spec.ts --grep @db
```

Run all new smoke tests:

```powershell
npx playwright test --grep "@smoke"
```

## Prioritized Implementation Plan

## Phase 1 - Stable API Contracts

Implement first:

1. `world-central-contracts.spec.ts`.
2. `search-by-name.spec.ts` for `/bench/name`.

Why first:

- Low setup cost.
- No need to trigger connector sync.
- High confidence signal for the new API surfaces.

Exit criteria:

- Connector definition tests pass.
- `/bench/name` exact-title test passes in enabled environment.

## Phase 2 - DB Verification for Existing Data

Implement:

1. `WorldCentralRawItemRepository`.
2. `WorldCentralDataItemRepository`.
3. DB-only checks for already seeded World Central data.

Why second:

- Uses existing DB helpers.
- Does not require connector lifecycle automation.

Exit criteria:

- New endpoint data can be found in both Postgres and Neo4j.
- Parser markdown markers exist in chunks.

## Phase 3 - Ingestion Trigger and Polling

Implement only after connector instance API is clear:

1. Create/update World Central connector instance.
2. Set selected endpoints.
3. Trigger rescan/sync.
4. Poll Postgres and Neo4j.

Exit criteria:

- Test can create or reuse a connector instance.
- Test can sync one endpoint and verify both DBs.

## Phase 4 - Chat/Retrieval E2E

Implement:

1. Known-item chat prompt.
2. Topical World Central chat prompt.
3. Citation validation.

Exit criteria:

- Chat answer cites the expected records.
- Known-item and topical intents both pass.

## Phase 5 - Access Control

Implement only when stable users/roles are available:

1. User with access can find/read.
2. User without access cannot find/read.
3. Invalid handle cannot read.

Exit criteria:

- No title/body/citation leakage across access boundaries.

## Automation Coverage Matrix

| Functional area | API test | Postgres check | Neo4j check | Chat check | Priority |
|---|---:|---:|---:|---:|---|
| `/bench/name` exact title | yes | optional | optional | no | P0 |
| `/bench/name` filters | yes | no | no | no | P0 |
| `/bench/name` telemetry gate | yes | no | no | no | P1 |
| Known-item chat | yes | no | optional | yes | P1 |
| Topical chat regression | yes | no | optional | yes | P1 |
| World Central connector schema | yes | no | no | no | P0 |
| Endpoint default values | yes | no | no | no | P0 |
| Endpoint scopes | no | yes | no | no | P1 |
| Raw items for new endpoints | no | yes | no | no | P1 |
| DataItems for new endpoints | no | no | yes | no | P1 |
| Chunk markdown markers | no | optional | yes | no | P1 |
| Search World Central by name | yes | optional | yes | optional | P2 |
| Repeated sync idempotency | yes | yes | yes | no | P2 |
| Access control | yes | optional | optional | yes | P2/P3 |

## Known Limitations

1. If `/bench/name` requires admin auth and no admin token helper exists, add authenticated repository support first.
2. If `answerLog` does not expose tool-call steps, tests should not assert direct tool routing. Use `/bench/name`, citations, and answer content as evidence.
3. If World Central API data is not stable, use mocked API or seeded DB data for deterministic tests.
4. If raw Postgres schema differs by migration state, adjust repository query column lists.
5. If provider external ids are not unique globally, duplicate checks must include collection/scope.
6. Chat tests can be non-deterministic due to LLM behavior. Keep deterministic API/DB checks as P0/P1 and chat quality as P1/P2.

## Minimal Pull Request Checklist for Automation

When adding these tests to `E:\Launch\playwright_node`, include:

- New API repository for `/bench/name`.
- Search-by-name validator.
- World Central contract tests.
- World Central Postgres repository.
- World Central Neo4j repository.
- At least one P0 search-by-name test.
- At least one P0 connector schema test.
- At least one DB test proving new endpoint data exists in Postgres and Neo4j.
- Tags for selective execution.
- Documentation in test names that states environment prerequisites.
- Attachments for failed responses and DB query summaries.

## Recommended Initial Automated Smoke Set

Start with these five tests:

1. `SBN-API-002`: empty name returns `400`.
2. `SBN-API-003`: exact known title returns rank 1.
3. `WC-CONTRACT-001`: World Central definition exists.
4. `WC-CONTRACT-003`: endpoint default list contains all v1.5 values.
5. `WC-INGEST-003`: Neo4j has DataItems and chunks for at least one new endpoint.

After those are stable, add:

6. Postgres endpoint scope check.
7. World Central parser markdown marker check.
8. Known-item chat citation check.
9. Repeated sync idempotency.
10. Access-control cases.

