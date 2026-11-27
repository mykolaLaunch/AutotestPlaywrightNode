# New Functionality Overview - 2026-06-08

## Purpose

This document describes the new functionality present on the current `dev` branch after the changes merged on 2026-06-03.

Covered changes:

1. `search_by_name` and `read_record` retrieval flow for locating records by title, filename, or document name.
2. World Central Connector v1.5 endpoint expansion and endpoint selection behavior.
3. REST ingestion scope changes that affect how connector endpoint data is represented in Postgres and Neo4j.

This document is intended for QA, SDE, and automation engineers. It describes expected behavior, testable surfaces, and risk areas.

## Source Change Summary

### PR 221 - Search by record name functionality

Main intent:

- Users can find a known document/file/spreadsheet/event by its title or filename.
- This is separate from topical search. For example:
  - Known-item lookup: "Find the CPS Los Angeles workbook".
  - Topical search: "What does CPS say about Los Angeles?".

Main implementation areas:

| Area | Files |
|---|---|
| Tool catalog | `src/Services/Retrieval/SearchAgentTools.cs` |
| Tool execution | `src/Services/Retrieval/SearchToolExecutor.cs` |
| Retrieval API | `src/Domain/Abstractions/Retrieval/IRetrievalExecutor.cs` |
| Graph store API | `src/Domain/Abstractions/Graph/IGraphStore.cs` |
| Neo4j implementation | `src/Adapters/Storage/Neo4jGraphStore.cs` |
| Title matching model | `src/Domain/Model/Retrieval/TitleMatch.cs` |
| Title normalization | `src/Platform/Common/TitleSearchNormalizer.cs` |
| Lucene title query helper | `src/Platform/Common/LuceneHelpers.cs` |
| Config | `src/Platform/Config/RetrievalOptions.cs`, `src/Api/LocalApi/appsettings.json` |
| Bench endpoint | `src/Api/LocalApi/Controllers/NameSearchBenchController.cs` |

### PR 219 - World Central Connector v1.5

Main intent:

- Expand World Central REST connector with new endpoint categories.
- Add endpoint-level selection to control what the connector syncs.
- Ensure every endpoint gets a stable data scope and every emitted item is stamped with that endpoint scope.

Main implementation areas:

| Area | Files |
|---|---|
| Connector endpoint catalog | `src/Services/Launch.Ai.Services.Connectors.WorldCentral/WorldCentralPlugin.cs` |
| Surveys parser | `src/Services/Launch.Ai.Services.Connectors.WorldCentral/SurveysParser.cs` |
| Apartments parser | `src/Services/Launch.Ai.Services.Connectors.WorldCentral/ApartmentsParser.cs` |
| Operating hours parser | `src/Services/Launch.Ai.Services.Connectors.WorldCentral/OperatingHoursParser.cs` |
| REST shard scope stamping | `src/Services/Connectors.RestDataScraper/RestDataShard.cs` |

## Feature 1: `search_by_name`

## Problem Solved

Before this feature, known-item requests and topical/content requests shared the same general search path. That caused a ranking conflict:

| User intent | Example | Expected behavior |
|---|---|---|
| Known-item lookup | "Find the CPS Los Angeles workbook" | Return the document whose name/title is CPS Los Angeles. |
| Topical/content search | "What does CPS say about Los Angeles?" | Search document body/content and answer from relevant chunks. |

The CPS Los Angeles workbook is the motivating case. The workbook title can match a user query very well, while the body may not contain the same terms. General semantic/fulltext search can therefore rank other documents higher because their body text contains stronger topical matches. The new design separates the two intents.

## User-Facing Behavior

When the user asks for a specific known item by name/title/filename, the agent should use `search_by_name`.

Example prompts expected to route to `search_by_name`:

- "Find the CPS Los Angeles workbook"
- "Open DASH 2026 LP file"
- "Show me the onboarding spreadsheet"
- "Find the document named Quarterly Budget"
- "Найди файл CPS Los Angeles"
- "Открой документ DASH 2026 LP"

When the user asks a content question, the agent should use normal `search`.

Example prompts expected to stay on `search`:

- "What does CPS say about Los Angeles?"
- "Summarize transportation notes for Los Angeles"
- "Какая информация есть по CPS в LA?"
- "What are the most important points in the onboarding spreadsheet?"

## Tool Catalog Behavior

The tool catalog is controlled by `RetrievalOptions.SearchByNameEnabled`.

| Config value | Expected catalog |
|---|---|
| `SearchByNameEnabled=false` | Existing tools only: `search`, `list_items`, `resolve_entity`. |
| `SearchByNameEnabled=true` | Existing tools plus `search_by_name` and `read_record`. |

The current `appsettings.json` in the branch sets:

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

## `search_by_name` Tool Contract

Purpose:

- Locate a specific document, file, spreadsheet, or event by title/name.
- Search title/name fields only.
- Ignore body relevance for ranking.

Input schema:

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | string | yes | The title, filename, or known item name. |
| `sources` | string[] | no | Optional source filter. |
| `dataItemTypes` | string[] | no | Optional data item type filter. |
| `limit` | number | no | Expected range is 1 to 25 after sanitization. |

Important behavior:

- The tool strips generic words before coverage scoring. Examples: `find`, `open`, `show`, `file`, `document`, `spreadsheet`, `workbook`.
- The meaningful name terms are then used for title-only retrieval.
- Results are ranked by title coverage and score.
- Strict matches require `Coverage >= SearchByNameMinCoverage`.
- If strict matches are empty, looser matches with `Coverage >= SearchByNameLooseCoverage` may be returned as approximate candidates.

## `read_record` Tool Contract

Purpose:

- Read the body of a specific record that was already located by `search_by_name`.

Input schema:

| Field | Type | Required | Notes |
|---|---|---|---|
| `handle` | string | yes | Request-scoped handle returned by `search_by_name`, for example `r1`. |

Important behavior:

- Handles are request-scoped and minted inside `SearchToolExecutor`.
- A handle is not a stable record id.
- A guessed or expired handle should not allow reading a record.
- If the handle is invalid, the tool returns a message similar to: `That record reference is no longer valid - search again.`

## Candidate vs Body Return Behavior

`SearchByNameEagerBody` controls whether the body is returned immediately for a unique strict match.

Current expected configuration:

```json
"SearchByNameEagerBody": false
```

With this value:

- `search_by_name` returns candidate rows, not full body chunks.
- The agent should call `read_record` if it needs record contents.
- This avoids returning a large body too early and keeps the known-item step clean.

If `SearchByNameEagerBody=true`:

- A single strict high-coverage match may return body chunks directly.
- This should be tested separately because it changes agent turn behavior and token usage.

## Bench Endpoint: `/bench/name`

Endpoint:

```http
POST /bench/name
```

Controller:

```text
src/Api/LocalApi/Controllers/NameSearchBenchController.cs
```

Purpose:

- Deterministic API surface for title-only lookup.
- Bypasses the full chat agent and LLM routing.
- Useful for automation and smoke checks.

Authorization:

- Requires policy `RetrievalAdmin`.

Feature gate:

- Controlled by `Retrieval:RerankerTelemetry`.
- If `RerankerTelemetry=false`, endpoint returns `404`.
- If `RerankerTelemetry=true`, endpoint is available.

Request body:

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

Response shape:

```json
{
  "count": 1,
  "elapsedMs": 12.34,
  "matches": [
    {
      "rank": 1,
      "dataItemId": "graph-id",
      "title": "CPS-- Los Angeles, USA 1-3 June 2026(1).xlsx",
      "source": "file-system",
      "dataItemType": "document",
      "coverage": 1,
      "score": 4.2,
      "isApproximate": false,
      "createdAtUtc": "2026-06-03T00:00:00Z"
    }
  ]
}
```

Key assertions:

- `status` is `200` when enabled and authorized.
- `count > 0` for known existing records.
- `matches[0].rank == 1`.
- `matches[0].title` contains expected title/name terms.
- `coverage >= SearchByNameMinCoverage` for strict matches.
- `isApproximate=false` for exact or strong name matches.
- `isApproximate=true` only when strict tier is empty and loose tier has candidates.

## Retrieval and Neo4j Behavior

The search uses the existing fulltext index over chunks:

```cypher
FOR (c:Chunk) ON EACH [c.text, c.titleSearch, c.tenantId]
```

Important properties:

| Entity | Property | Purpose |
|---|---|---|
| `DataItem` | `titleSearch` | Normalized title for title matching. |
| `Chunk` | `titleSearch` | Denormalized title on leading chunks for fulltext lookup. |
| `DataItem` | `source` | Connector/source filter. |
| `DataItem` | `externalId` | Provider item id / file external id. |
| `DataItem` | `collectionId` | Connector category where available. |
| `DataItem` | `rawVersionId` | Link back to raw storage version. |

Expected graph behavior:

- Title search should not rank documents by body content.
- Multiple chunks from the same `DataItem` should collapse to one result row.
- Access scope must be applied through `IRetrievalExecutor`, not by calling graph store unscoped.
- `search_by_name` should not expose records outside the caller access scope.

## Search by Name Risks

| Risk | Why it matters | Test focus |
|---|---|---|
| Agent chooses wrong tool | Known-item and topical intents are close. | Chat prompts with both intent types. |
| Title coverage too strict | Extra words in user prompt can suppress valid records. | Requests with filler words and document type nouns. |
| Title coverage too loose | Wrong similarly named item can rank first. | Approximate result tests. |
| Access leak | Name lookup could reveal hidden records. | Multi-user or restricted-scope tests. |
| Invalid handle reuse | `read_record` handle is request-scoped. | Try invalid handle and cross-request behavior. |
| Eager body mode | Returning full body can affect token budget and agent path. | Separate config test if enabled. |

## Feature 2: World Central Connector v1.5

## Connector Identity

| Property | Value |
|---|---|
| Connector id | `world-central` |
| Connector display name | `World Central` |
| Scope type | `worldcentral_endpoint` |
| Plugin version | `1.0.0` |
| Vendor | `Launch.Ai` |

## Endpoint Catalog

World Central now has a single endpoint catalog used for:

1. Building scrapers at runtime.
2. Exposing endpoint choices to connector settings UI through `GetEndpoints`.
3. Providing stable endpoint ids used as scope external ids.

Current endpoint catalog:

| Value | Label | REST path | Parser |
|---|---|---|---|
| `ports` | Ports | `/api/Ports` | `PortsParser` |
| `ports_visits` | Port Visits | `/api/Ports/visits` | `PortsVisitsParser` |
| `events` | Events | `/api/Events` | `EventsParser` |
| `logbooks` | Logbooks | `/api/Logbooks` | `LogbooksParser` |
| `surveys` | Surveys | `/api/Surveys` | `SurveysParser` |
| `apartments` | Apartments | `/api/Apartments` | `ApartmentsParser` |
| `persons_residents` | Residents | `/api/Persons/residents` | `PersonsResidentsParser` |
| `persons_passengers` | Passengers | `/api/Persons/passengers` | `PersonsPassengersParser` |
| `operating_hours` | Operating Hours | `/api/OperatingHours` | `OperatingHoursParser` |

Important note:

- The v1.5 values use underscores for several endpoint ids: `ports_visits`, `persons_residents`, `persons_passengers`, `operating_hours`.
- Older QA docs may mention hyphenated ids such as `port-visits`. For this build, use the current code values above.

## Endpoint Selection Settings

The connector settings schema now includes:

```json
{
  "endpoints": {
    "type": "array",
    "items": { "type": "string" },
    "minItems": 0,
    "default": [
      "ports",
      "ports_visits",
      "events",
      "logbooks",
      "surveys",
      "apartments",
      "persons_residents",
      "persons_passengers",
      "operating_hours"
    ]
  }
}
```

Expected behavior:

- The admin can select which endpoint categories sync.
- Deselected endpoints should not create active scrapers for that connector instance.
- Selected endpoints should create one shard/scraper each.
- The connector can expose endpoint options dynamically through `GetEndpoints`.
- The schema also contains fallback options for UI resilience.

## Scope Registration Behavior

Each endpoint scraper declares:

| Value | Meaning |
|---|---|
| `ScopeType` | `worldcentral_endpoint` |
| `ScopeExternalId` | Endpoint catalog value, for example `surveys`. |
| `ScopeName` | Endpoint label, for example `Surveys`. |

`RestDataShard` now works as one shard per scraper. During a poll cycle:

1. The shard upserts one `ops.data_scope` row for its endpoint.
2. The shard receives the `scopeId`.
3. Every ingested `RestDataItem` from that endpoint is processed with this `ScopeId`.
4. Runtime reconciliation is suppressed per shard to avoid marking sibling endpoint scopes as removed.

Expected DB impact:

- `ops.data_scope` has one row per selected World Central endpoint.
- `raw.raw_item.scope_id` or downstream ingestion context should point to the endpoint scope where schema supports it.
- Neo4j `DataItem` should retain enough metadata to identify source, external id, raw version, and collection id.

## Common Parser Input Tolerance

The three new parsers accept these response shapes:

1. Object with `items` array:

```json
{
  "items": [
    { "id": "item-1" }
  ]
}
```

2. Top-level array:

```json
[
  { "id": "item-1" }
]
```

3. Single top-level object:

```json
{ "id": "item-1" }
```

Unexpected root type should fail parsing.

## New Parser: Surveys

Endpoint:

```text
GET /api/Surveys
```

Collection id:

```text
surveys
```

Required fields:

| Field | Requirement |
|---|---|
| `id` | Required. Missing or blank id fails the item. |

Date behavior:

- `createdDate` is optional.
- If `createdDate` is missing or unparseable, parser falls back to `DateTime.UtcNow`.
- `CreationDate` and `UpdateDate` both use the selected created date.

Title behavior:

| Condition | Markdown title |
|---|---|
| `name` has value | `# {name}` |
| `name` missing/blank | `# Survey {id}` |

Generated sections:

| Section | When present |
|---|---|
| `## Survey` | Always. |
| `## Event` | When `event` object exists. |
| Survey responses section | When `surveyResponses` array exists. |

Important top-level fields mapped in `## Survey`:

- `id`
- `name`
- `status`
- `type`
- `startType`
- `specificStartDate`
- `closeType`
- `specificCloseDate`
- `closeAfterDays`
- `started`
- `effectiveStartDate`
- `createdDate`
- `sendEmailOnStart`
- `emailSubject`
- `sendPushNotificationOnStart`
- `pushNotificationTitle`

Important nested event fields:

- `id`
- `description`
- `startTime`
- `endTime`
- `status`
- `shipShore`
- `type`
- `programStatus`
- `isCancelled`

Expected search behavior:

- Known-item prompt by survey name should be findable through `search_by_name`.
- Content prompt about survey status, email subject, event description, or responses should be answerable through normal `search`.

## New Parser: Apartments

Endpoint:

```text
GET /api/Apartments
```

Collection id:

```text
apartments
```

Required fields:

| Field | Requirement |
|---|---|
| `id` | Required. Missing or blank id fails the item. |

Date behavior:

- `createdDate` is optional and falls back to `DateTime.UtcNow`.
- `updatedDate` is optional and falls back to selected `createdDate`.

Title behavior:

| Condition | Markdown title |
|---|---|
| Apartment number can be built | `# Apartment {number}` |
| Number missing/blank | `# Apartment {id}` |

Generated sections:

| Section | When present |
|---|---|
| `## Apartment` | Always. |
| Current Owners | When `currentOwnerships` array exists and contains useful values. |
| Ownership History | When `ownershipHistory` array exists and contains useful values. |

Important fields mapped in `## Apartment`:

- Number
- Apartment Type
- Deck
- Location
- Square Footage
- Living Room Square Footage
- Bedroom Square Footage
- General Configuration
- Main Bedroom
- Bedroom 2
- Bedroom 3
- Additional Bedroom
- Living Room
- Kitchen
- Bed Configuration
- Bedrooms
- Baths
- Occupancy
- Guest Stay Program
- Contract Bookings
- Emergency Approval
- Separate Finance Reporting
- Original Designer
- Usage
- Misc Info
- Color Scheme

Expected search behavior:

- Known-item prompt by apartment number should find the apartment title.
- Content prompt about owner, deck, occupancy, or configuration should retrieve body chunks.

## New Parser: Operating Hours

Endpoint:

```text
GET /api/OperatingHours
```

Collection id:

```text
operating_hours
```

Required fields:

| Field | Requirement |
|---|---|
| `id` | Required. Missing or blank id fails the item. |
| `createdDate` | Required by parser. Missing/unparseable date fails the item. |

Date behavior:

- `CreationDate` and `UpdateDate` both use `createdDate`.

Title behavior:

| Condition | Markdown title |
|---|---|
| `title` has value | `# {title}` |
| `title` missing/blank | `# Operating Hours {id}` |

Generated sections:

| Section | When present |
|---|---|
| Top-level table | Always. |
| `## Dining Venues` | When `diningVenuesSections` contains category/hours rows. |
| `## Opening Hours` | When `openingHoursSections` contains rows. |
| `## Bars & Lounges` | When `barsLoungesSections` contains rows. |

Important top-level fields:

- Title
- Status
- Created Date
- Publication Date

Expected search behavior:

- Known-item prompt by operating-hours title should find the record.
- Content prompt about dining venue hours, opening hours, or bar/lounge hours should retrieve body chunks.

## World Central Risks

| Risk | Why it matters | Test focus |
|---|---|---|
| Endpoint ids changed | Existing tests may use old hyphenated values. | Validate current underscore ids. |
| Endpoint selection not applied | Deselected endpoints could still ingest data. | Configure selected-only sync and check both DBs. |
| Scope reconciliation bug | One endpoint shard could mark sibling scopes removed. | Multi-endpoint sync, then selected endpoint retry. |
| Parser ignores fields | Generated markdown only includes mapped fields. | Verify required sections and key fields in body/chunks. |
| Missing required date/id | Parser can fail item or endpoint. | Negative parser data through mocked API if available. |
| Duplicate ingestion | Retry could duplicate unchanged records. | Run repeated sync and check duplicate external ids. |
| Search not updated | Records may exist in raw DB but not Neo4j chunks/title index. | Verify Postgres and Neo4j together. |

## Data Verification Surfaces

## API

Recommended API surfaces:

- `GET /health`
- `GET /admin/connectors/definitions`
- `POST /admin/connectors/rescan`
- Connector instance create/update/enable/sync endpoints if available in the environment.
- `POST /bench/name`
- `POST /chat` with `includeAnswerLog=true`

## Postgres

Important tables:

| Table | Purpose |
|---|---|
| `ops.connector_instance` | Connector instance metadata and settings. |
| `ops.data_scope` | Endpoint-level scopes for World Central. |
| `raw.raw_item` | Raw item identity and source metadata. |
| `raw.raw_version` | Versioned raw content / ingestion versions. |

Useful expected filters:

```sql
source = 'world-central'
```

Expected World Central scope type:

```sql
scope_type = 'worldcentral_endpoint'
```

Expected endpoint scope external ids:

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

## Neo4j

Important labels and relationships:

| Graph item | Purpose |
|---|---|
| `(:DataItem)` | One ingested logical record. |
| `(:Chunk)` | Searchable chunk text. |
| `(:DataItem)-[:HAS_CHUNK]->(:Chunk)` | Record-to-content link. |

Expected World Central filter:

```cypher
d.source = 'world-central'
```

Important fields:

- `d.externalId`
- `d.source`
- `d.sourceAccount`
- `d.collectionId`
- `d.dataItemType`
- `d.createdAtUtc`
- `d.rawVersionId`
- `d.titleSearch`
- `c.text`
- `c.titleSearch`

## Suggested End-to-End Validation Flow

1. Confirm API is healthy.
2. Confirm connector definitions contain World Central and all endpoint options.
3. Configure World Central with a limited endpoint set, for example `surveys`, `apartments`, `operating_hours`.
4. Run sync/rescan.
5. Validate Postgres scopes and raw items.
6. Validate Neo4j DataItems and chunks.
7. Use `/bench/name` to locate one known item from each new endpoint.
8. Use chat with content prompts and citations.
9. Run sync again and verify no duplicates.
10. Change endpoint selection and verify deselected endpoints do not ingest new records.

## Pass Criteria

The new functionality passes when:

- `search_by_name` deterministically returns expected known items by title/name.
- Normal topical search still retrieves by content.
- `read_record` only reads records located through valid request-scoped handles.
- World Central connector definitions expose all current endpoint options.
- Selected World Central endpoints ingest data into Postgres and Neo4j.
- New parser outputs produce useful markdown sections and searchable chunks.
- Repeated sync does not duplicate unchanged records.
- Access boundaries are preserved for both title lookup and record reading.

## Fail Criteria

Fail the tested build when:

- `/bench/name` returns body-only competitors above exact title matches.
- `search_by_name` returns records outside the caller access scope.
- `read_record` reads a guessed or expired handle.
- Connector definitions omit `surveys`, `apartments`, or `operating_hours`.
- Selected new endpoints do not create raw items or Neo4j DataItems.
- Deselected endpoints still ingest new records.
- Endpoint scopes are missing or use wrong external ids.
- Parser output has missing mandatory sections for valid source records.
- Second sync creates duplicates for unchanged World Central records.

