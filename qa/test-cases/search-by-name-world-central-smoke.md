# Search by name and World Central smoke test cases

Status: Draft

Scope: Read-only automation coverage for `search_by_name`, `/bench/name`, and World Central v1.5 connector data already present in the environment.

Source documents:
- `documentation/08.06.2026/new-functionality-overview.md`
- `documentation/08.06.2026/playwright-api-db-automation-guide.md`
- `documentation/08.06.2026/minimal-smoke-manual-test-plan.md`

Assumptions:
- LocalApi is running and reachable through `API_BASE_URL`.
- Auth variables are configured for at least `admin` and one non-admin role.
- `Retrieval:RerankerTelemetry=true` in environments where positive `/bench/name` tests are expected to pass.
- `CPS Los Angeles` is available as the default known-title lookup target. Automation should keep this value in one easily changed constant or environment variable.
- World Central data already exists in Postgres and Neo4j. These cases do not create, update, enable, disable, rescan, or sync connector instances.

## SBN-API-001

Title: Non-admin user cannot access `/bench/name`

Priority: High

Scope: Search by name authorization boundary

Preconditions:
- LocalApi is running.
- A non-admin role token is available, for example `viewer` or `user`.
- `/bench/name` is protected by the `RetrievalAdmin` policy.

Test steps:
1. Request a bearer token for a configured non-admin role.
2. Send `POST /bench/name` with the non-admin bearer token.
3. Use payload `{ "name": "CPS Los Angeles", "limit": 5 }`.
4. Read the response status.

Expected results:
- Response status is `401` or `403`.
- The response does not return `matches`.
- The endpoint does not reveal candidate titles or document metadata to the non-admin role.

Automation candidate: Yes

Notes / data needs:
- The exact non-admin role should be configurable. Prefer `viewer` if available, otherwise use `user`.

## SBN-API-002

Title: Admin receives validation error for empty `/bench/name` query

Priority: High

Scope: Search by name request validation

Preconditions:
- LocalApi is running.
- Admin bearer token is available.
- `/bench/name` is reachable in the target environment.

Test steps:
1. Request an admin bearer token.
2. Send `POST /bench/name` with the admin bearer token.
3. Use payload `{ "name": "", "limit": 5 }`.
4. Read the response status and body.

Expected results:
- Response status is `400`.
- Response body contains `name is required`.
- No search results are returned for an empty name.

Automation candidate: Yes

Notes / data needs:
- This test is independent of indexed data.

## SBN-API-003

Title: Admin can find the default known title through `/bench/name`

Priority: Critical

Scope: Search by name positive title-only lookup

Preconditions:
- LocalApi is running.
- Admin bearer token is available.
- `Retrieval:RerankerTelemetry=true`.
- Default known title exists in indexed retrieval data. Default value: `CPS Los Angeles`.

Test steps:
1. Load the known title from a single configurable value, defaulting to `CPS Los Angeles`.
2. Load expected title terms from a single configurable value, defaulting to `CPS,Los Angeles`.
3. Request an admin bearer token.
4. Send `POST /bench/name` with the known title, `limit: 5`, and no source filter.
5. Parse the JSON response.
6. Validate the top match.

Expected results:
- Response status is `200`.
- `count` is greater than `0`.
- `matches` is a non-empty array.
- `matches[0].rank` is `1`.
- `matches[0].title` contains all configured expected title terms.
- `matches[0].coverage` is greater than or equal to `0.75`.
- `matches[0].isApproximate` is `false`.

Automation candidate: Yes

Notes / data needs:
- Do not scatter the title or expected terms across spec code. Keep them in one test-data object or environment-backed config so the lookup target can be changed with minimal edits.

## SBN-API-004

Title: `/bench/name` respects source filters

Priority: High

Scope: Search by name filtering

Preconditions:
- LocalApi is running.
- Admin bearer token is available.
- `Retrieval:RerankerTelemetry=true`.
- Default known title exists in file-system indexed data. Default value: `CPS Los Angeles`.

Test steps:
1. Request an admin bearer token.
2. Send `POST /bench/name` with the known title, `limit: 5`, and `sources: ["file-system"]`.
3. Parse the response and inspect all returned matches.
4. Send `POST /bench/name` with the same known title, `limit: 5`, and `sources: ["world-central"]`.
5. Parse the response and inspect all returned matches.

Expected results:
- The file-system filtered request returns status `200`.
- If matches are returned for the file-system filtered request, every match has `source === "file-system"`.
- The world-central filtered request returns status `200`.
- The world-central filtered response either has `count === 0` or every returned match has `source === "world-central"`.
- A file-system match must not appear in the world-central filtered response.

Automation candidate: Yes

Notes / data needs:
- This case validates source filtering, not whether World Central has a similarly named record.

## WC-CONTRACT-001

Title: World Central connector definition is available

Priority: Critical

Scope: World Central connector API contract

Preconditions:
- LocalApi is running.
- A bearer token with `ConnectorRead` access is available. Admin token is acceptable.

Test steps:
1. Request a bearer token with connector definition read access.
2. Send `GET /admin/connectors/definitions`.
3. Parse the JSON response as an array.
4. Find the connector definition where `connectorId` is `world-central`.
5. Inspect the display name and metadata.

Expected results:
- Response status is `200`.
- The connector definitions response is a non-empty array.
- A connector definition with `connectorId === "world-central"` exists.
- The connector display name is `World Central`.
- Version metadata is present.

Automation candidate: Yes

Notes / data needs:
- This is the base diagnostic case for World Central contract tests.

## WC-CONTRACT-002

Title: World Central settings schema exposes v1.5 endpoint defaults

Priority: Critical

Scope: World Central endpoint selection contract

Preconditions:
- LocalApi is running.
- A bearer token with `ConnectorRead` access is available. Admin token is acceptable.
- World Central connector definition is available.

Test steps:
1. Request connector definitions from `GET /admin/connectors/definitions`.
2. Find the `world-central` connector definition.
3. Read `settingsSchema.jsonSchema`.
4. Parse `settingsSchema.jsonSchema` as JSON.
5. Read `properties.endpoints`.
6. Validate the endpoint setting type and defaults.
7. Read `properties.endpoints.x-ui.fallbackOptions`.
8. Validate fallback option values and labels.

Expected results:
- `properties.endpoints` exists.
- `properties.endpoints.type` is `array`.
- `properties.endpoints.items.type` is `string`.
- `properties.endpoints.minItems` is `0`.
- Default endpoint values include `ports`, `ports_visits`, `events`, `logbooks`, `surveys`, `apartments`, `persons_residents`, `persons_passengers`, and `operating_hours`.
- Fallback options include labels and values for `Surveys`, `Apartments`, and `Operating Hours`.
- Stale hyphenated endpoint ids such as `port-visits`, `persons-residents`, `persons-passengers`, and `operating-hours` are not required or used by the current schema.
- `x-ui.widget` is `multiselect`.
- `x-ui.dataSource.endpoint` includes `/admin/instances/{instanceId}/call/GetEndpoints`.

Automation candidate: Yes

Notes / data needs:
- The schema is expected to be returned as a JSON string under `settingsSchema.jsonSchema`.

## WC-DB-001

Title: World Central endpoint scopes and raw items exist in Postgres

Priority: High

Scope: World Central Postgres data verification

Preconditions:
- Postgres test database is reachable through configured `.env` values.
- World Central data already exists in the database.
- Connector instances must not be modified by this test.

Test steps:
1. Query `ops.data_scope` where `scope_type = 'worldcentral_endpoint'`.
2. Verify endpoint scope rows.
3. Query `raw.raw_item` where `source = 'world-central'`.
4. Query raw items joined to endpoint scopes for `surveys`, `apartments`, and `operating_hours`.
5. Inspect source identity, external ids, and scope linkage.

Expected results:
- At least one World Central endpoint scope row exists.
- Scope rows use `scope_type = 'worldcentral_endpoint'`.
- Scope external ids use current underscore ids.
- For seeded endpoints that have data, raw items exist with `source = 'world-central'`.
- Raw item `external_id` values are non-empty.
- Raw item `scope_id` is present when the row is linked to an endpoint scope.
- New endpoint ids `surveys`, `apartments`, and `operating_hours` are represented when seeded data exists for them.

Automation candidate: Yes

Notes / data needs:
- If a target environment does not contain all three new endpoints, the automated validator should report exactly which endpoint is missing rather than assuming sync failure.

## WC-NEO4J-001

Title: World Central DataItems and chunks exist for new endpoints in Neo4j

Priority: High

Scope: World Central graph and parser output verification

Preconditions:
- Neo4j test database is reachable through configured `.env` values.
- World Central data already exists in Neo4j.
- Connector instances must not be modified by this test.

Test steps:
1. Query Neo4j `DataItem` counts for `source = 'world-central'` grouped by `collectionId`.
2. Verify that new endpoint collection ids are present when seeded data exists.
3. For `surveys`, query sample chunks from `(:DataItem)-[:HAS_CHUNK]->(:Chunk)`.
4. For `apartments`, query sample chunks from `(:DataItem)-[:HAS_CHUNK]->(:Chunk)`.
5. For `operating_hours`, query sample chunks from `(:DataItem)-[:HAS_CHUNK]->(:Chunk)`.
6. Inspect `externalId`, `collectionId`, `titleSearch`, `rawVersionId`, and chunk text.
7. Validate parser markers in chunk text.

Expected results:
- World Central DataItems exist in Neo4j.
- New endpoint collection ids `surveys`, `apartments`, and `operating_hours` are present when seeded data exists.
- For each present new endpoint, at least one DataItem has at least one chunk.
- Chunk text is non-empty.
- `titleSearch` is non-empty for records with readable titles.
- Survey chunks contain `## Survey`.
- Apartment chunks contain `## Apartment`.
- Operating hours chunks contain top-level fields such as `Title` and `Status`, and may contain section markers such as `Dining Venues`, `Opening Hours`, or `Bars & Lounges` when source data includes those sections.

Automation candidate: Yes

Notes / data needs:
- This case validates graph ingestion and parser output. It does not trigger ingestion.

