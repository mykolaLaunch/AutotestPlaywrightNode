# Minimal Smoke Manual Test Plan - 2026-06-08

## Purpose

This is the minimum manual smoke plan for SDE/QA validation of the 2026-06-03 changes on the current `dev` branch.

The goal is not full regression. The goal is to quickly answer:

1. Does the app start?
2. Is `search_by_name` usable for known-item lookup?
3. Did normal content search keep working?
4. Does World Central expose the new endpoint options?
5. Can at least one new World Central endpoint sync into Postgres and Neo4j?
6. Are records searchable after ingestion?

Target duration:

- 30 to 60 minutes if environment is already prepared.
- 90 minutes if connector sync must be configured from scratch.

## Scope

Smoke covers:

- API health.
- Connector definitions.
- `search_by_name` deterministic bench endpoint.
- One chat known-item prompt.
- One chat topical/content prompt.
- World Central connector endpoint catalog.
- One World Central sync with at least one new endpoint.
- Minimal Postgres and Neo4j verification.

Smoke does not cover:

- Full access-control matrix.
- All World Central endpoints.
- All parser fields.
- Full LLM answer quality.
- Long-running incremental sync tests.
- UI layout or visual tests.

## Required Environment

| Requirement | Expected value |
|---|---|
| Branch | Current `dev` branch containing PR 219 and PR 221. |
| API | LocalApi running. |
| API base URL | Usually `https://localhost:5198` or `https://localhost:5199`. |
| Postgres | Test DB reachable. |
| Neo4j | Test DB reachable. |
| Auth | Admin/test user available. |
| World Central | Valid API or mocked API with at least one item for a new endpoint. |

## Required Config

For `search_by_name`:

```json
{
  "Retrieval": {
    "SearchByNameEnabled": true,
    "SearchByNameEagerBody": false,
    "SearchByNameMinCoverage": 0.75,
    "SearchByNameLooseCoverage": 0.5
  }
}
```

For `/bench/name` only:

```json
{
  "Retrieval": {
    "RerankerTelemetry": true
  }
}
```

Important:

- `RerankerTelemetry` is a local benchmark/debug flag. Turn it on for smoke if `/bench/name` is used.
- If `RerankerTelemetry=false`, `/bench/name` returning `404` is expected.

## Smoke Test Data

Choose these before starting:

| Reference | Example | Required |
|---|---|---|
| Known file/document title | `CPS Los Angeles` or any real ingested file title | yes |
| Topical query target | A phrase contained in the same or another document body | yes |
| World Central endpoint | `surveys`, `apartments`, or `operating_hours` | yes |
| World Central record name/title | Survey name, Apartment number, or Operating Hours title | yes |

If no CPS workbook exists in the environment, choose any indexed record whose title is known and human-readable.

## Smoke 1 - API Health

### Steps

1. Call:

```http
GET /health
```

2. Check response status.

### Expected Result

- Response status is success, normally `200`.
- Body indicates the API is alive.
- No startup errors appear in API logs.

### Fail If

- API is unavailable.
- Startup errors mention retrieval, Neo4j index, connector plugin loading, or DB migrations.

## Smoke 2 - Connector Definitions Include World Central v1.5 Endpoints

### Steps

1. Call:

```http
GET /admin/connectors/definitions
```

2. Find connector with id:

```text
world-central
```

3. Inspect its settings schema.
4. Confirm `endpoints` setting exists.
5. Confirm endpoint options include:

```text
ports
ports_visits
events
logbooks
surveys
apartments
persons_residents
persons_passengers
operating_hours
```

### Expected Result

- World Central connector definition exists.
- Settings include `pollIntervalSeconds`.
- Settings include `endpoints`.
- `Surveys`, `Apartments`, and `Operating Hours` are present.
- Existing endpoints are still present.

### Fail If

- World Central connector is missing.
- Any new endpoint is missing.
- Endpoint ids use stale hyphenated values instead of current underscore values.

## Smoke 3 - `/bench/name` Availability

### Steps

1. Ensure `Retrieval:RerankerTelemetry=true`.
2. Call:

```http
POST /bench/name
Content-Type: application/json
```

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

Use a real known title if `CPS Los Angeles` is not available.

### Expected Result

- Response status is `200`.
- `count > 0`.
- `matches` is non-empty.
- First result title contains the important terms from the query.
- First result has `coverage >= 0.75`.
- First result has `isApproximate=false` for a strong title match.

### Fail If

- Endpoint returns `404` while `RerankerTelemetry=true`.
- Endpoint returns `401/403` for an admin tester.
- A body-only competitor ranks above a direct title match.
- `coverage` is below `SearchByNameMinCoverage` for an exact title.

## Smoke 4 - Known-Item Chat Prompt

### Steps

1. Call chat endpoint with `includeAnswerLog=true`.
2. Use a known-item prompt.

Example:

```json
{
  "query": "Find the CPS Los Angeles workbook",
  "model": "string",
  "includeAnswerLog": true
}
```

If needed, replace with a real title from the environment.

### Expected Result

- Response status is `200`.
- Answer identifies or cites the expected file/document.
- Citations include the expected title or source.
- `answerLog` is present.

### Preferred Diagnostic

If tool-call steps are exposed in `answerLog`, verify:

- `search_by_name` was used.
- `read_record` was used only if body content was needed.

If tool-call steps are not exposed, use citations and `/bench/name` as indirect evidence.

### Fail If

- The answer cites unrelated content.
- The expected document is not found even though `/bench/name` finds it.
- The answer invents that the document does not exist.

## Smoke 5 - Topical Chat Prompt Regression

### Steps

1. Call chat endpoint with `includeAnswerLog=true`.
2. Use a content question, not a known-item command.

Example:

```json
{
  "query": "What does the CPS Los Angeles workbook say about the event schedule?",
  "model": "string",
  "includeAnswerLog": true
}
```

Use a content question with known ground truth in the environment.

### Expected Result

- Response status is `200`.
- Answer contains facts from document body/content.
- Citations point to relevant records.
- The response is not just a candidate list of filenames.

### Preferred Diagnostic

If tool-call steps are exposed in `answerLog`, verify normal `search` is used for this prompt.

### Fail If

- The answer only returns title matches and does not answer the content question.
- Citations are unrelated.
- Previously passing content search behavior is broken.

## Smoke 6 - Configure World Central With One New Endpoint

### Recommended Endpoint

Use one of:

```text
surveys
apartments
operating_hours
```

For fastest smoke, choose the endpoint with known available data in the test World Central API.

### Steps

1. Create or edit a World Central connector instance.
2. Select only one new endpoint, for example:

```json
{
  "endpoints": ["surveys"]
}
```

3. Save settings.
4. Enable connector.
5. Trigger sync/rescan or wait for poll.

### Expected Result

- Connector settings save successfully.
- Sync starts without plugin/schema errors.
- Logs show the selected endpoint path was called.
- No unselected new endpoint is called during this smoke.

### Fail If

- Settings cannot save with `endpoints`.
- The endpoint option is not accepted.
- Sync calls all endpoints when only one endpoint was selected.

## Smoke 7 - Postgres Verification for World Central

### Endpoint Scope Check

Run a query like:

```sql
SELECT
  id,
  instance_id,
  scope_type,
  scope_external_id,
  name,
  is_removed
FROM ops.data_scope
WHERE scope_type = 'worldcentral_endpoint'
ORDER BY scope_external_id;
```

Expected:

- A row exists for the selected endpoint.
- `scope_external_id` equals selected endpoint id, for example `surveys`.
- `name` is the readable label, for example `Surveys`.

### Raw Item Check

Run a query like:

```sql
SELECT
  id,
  tenant_id,
  source,
  source_account,
  external_id,
  instance_id,
  scope_id,
  created_utc,
  updated_utc
FROM raw.raw_item
WHERE source = 'world-central'
ORDER BY created_utc DESC
LIMIT 20;
```

Expected:

- At least one row exists after sync.
- `source = 'world-central'`.
- `external_id` is not empty.
- `instance_id` is set.
- `scope_id` points to the selected endpoint scope where available.

### Fail If

- No raw items are created for selected endpoint.
- Raw item source is wrong.
- Scope id is missing when endpoint scope should be attached.
- Raw items appear for endpoints that were not selected.

## Smoke 8 - Neo4j Verification for World Central

### Count by Collection

Run:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central'
RETURN
  d.collectionId AS collectionId,
  count(DISTINCT d) AS dataItems
ORDER BY collectionId;
```

Expected:

- Selected endpoint appears as `collectionId`.
- For example: `surveys`, `apartments`, or `operating_hours`.

### Chunk Check

Run:

```cypher
MATCH (d:DataItem)-[h:HAS_CHUNK]->(c:Chunk)
WHERE d.source = 'world-central'
  AND d.collectionId = '<selected-endpoint>'
RETURN
  d.externalId AS externalId,
  d.collectionId AS collectionId,
  d.titleSearch AS titleSearch,
  h.i AS chunkIndex,
  c.text AS text
ORDER BY d.createdAtUtc DESC, h.i ASC
LIMIT 10;
```

Replace `<selected-endpoint>` with `surveys`, `apartments`, or `operating_hours`.

Expected:

- At least one `DataItem` has chunks.
- `titleSearch` is not empty for records with a readable title.
- Chunk text contains generated markdown.

Expected text markers:

| Endpoint | Expected marker |
|---|---|
| `surveys` | `## Survey` |
| `apartments` | `## Apartment` |
| `operating_hours` | `Dining Venues`, `Opening Hours`, or `Bars & Lounges` when source data has sections |

### Fail If

- Data exists in Postgres but not Neo4j.
- Neo4j DataItems have no chunks.
- Chunk text is empty.
- `collectionId` is stale or wrong.

## Smoke 9 - World Central Search by Name

### Steps

1. Pick a title/name from Neo4j chunk title or first markdown header.
2. Call `/bench/name`.

Example for apartment:

```json
{
  "name": "Apartment 1201",
  "limit": 5,
  "sources": ["world-central"],
  "dataItemTypes": null,
  "fromUtc": null,
  "toUtc": null
}
```

Example for operating hours:

```json
{
  "name": "Operating Hours",
  "limit": 5,
  "sources": ["world-central"],
  "dataItemTypes": null,
  "fromUtc": null,
  "toUtc": null
}
```

### Expected Result

- Response status is `200`.
- First match belongs to `source = world-central`.
- First match title matches selected record.
- `coverage >= 0.75` for a clear title query.

### Fail If

- Record exists in Neo4j but is not found by name.
- Result comes from unrelated source despite `sources: ["world-central"]`.

## Smoke 10 - World Central Chat Retrieval

### Steps

Ask one content question for the selected endpoint.

Examples:

For surveys:

```text
Show me the status and email subject for the survey named <SurveyName>.
```

For apartments:

```text
What deck and occupancy are listed for apartment <ApartmentNumber>?
```

For operating hours:

```text
What opening hours are listed for <OperatingHoursTitle>?
```

### Expected Result

- Chat returns `200`.
- Answer references the selected World Central record.
- Citation/source points to World Central data.
- Answer content is supported by Neo4j chunk text.

### Fail If

- Chat says no data exists while Neo4j has chunks.
- Answer uses a wrong endpoint/category.
- Answer fabricates fields not present in chunk text.

## Minimum Smoke Exit Criteria

Smoke passes when all of the following are true:

- API health passes.
- World Central connector definition includes all v1.5 endpoint options.
- `/bench/name` can find one known record by name.
- Chat can answer one known-item prompt.
- Chat can answer one topical/content prompt.
- One new World Central endpoint syncs into Postgres.
- The same endpoint appears in Neo4j with chunks.
- A World Central record can be found by name or cited in chat.

## Smoke Evidence to Save

For each run, save:

- Environment name.
- API base URL.
- Branch/build.
- `Retrieval` flags used.
- `/bench/name` request/response.
- Chat request/response for known-item prompt.
- Chat request/response for topical prompt.
- Connector endpoint selection JSON.
- Postgres query output for `ops.data_scope`.
- Postgres query output for `raw.raw_item`.
- Neo4j query output for `DataItem` and chunks.
- Any API/server logs for failed sync.

## Quick Failure Triage

| Symptom | Likely area | First check |
|---|---|---|
| `/bench/name` returns `404` | Config | `Retrieval:RerankerTelemetry` must be true. |
| `/bench/name` returns `401/403` | Auth | Tester needs `RetrievalAdmin`. |
| Known item not found | Title indexing | Check `d.titleSearch` and `c.titleSearch` in Neo4j. |
| Chat finds wrong doc | Agent routing or citation | Compare `/bench/name` result with chat citation. |
| World Central endpoints missing | Connector definition | Check `WorldCentralPlugin.EndpointCatalog`. |
| Raw rows exist but no graph data | Ingestion/indexing | Check ingestion logs and `rawVersionId`. |
| Graph rows have no chunks | Markdown/body parsing or ingestion | Inspect raw version content and chunk creation logs. |
| Wrong collection id | Endpoint catalog mismatch | Use underscore endpoint ids from current code. |

