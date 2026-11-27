# Playwright API handoff — dev, 05 October 2026

Use this document as the implementation prompt. Implement the 52 API cases listed below with exactly the same IDs, prompts, prerequisites, queries and expected outcomes as `cases-2026-10-05.json` and `qase-import-2026-10-05.csv`. The Russian plan is `manual-test-plan-2026-10-05.html`.

Scope: `05645e99e72b1a1a05a899d514893eeae873406f` exclusive → `e12b6f2d9faa9ba7cff78d018b5990f64b274be0` inclusive, current branch `dev`. All 53 first-parent commits are accounted for in `source-audit-2026-10-05.json`. The base already includes Feedback category wording; PR378 has no new category diff in this scope. PR387 is test-only.

## Deliverable and boundaries

Create one `october-05-merged-changes.spec.ts`, independently runnable `test(...)` cases with these IDs. Inspect the actual Playwright project before implementing and reuse its auth provider, configured baseURL, database clients, SSE parser, fixtures and logging. Preserve unrelated tests. This task is to write API tests; do not change application code, send real feedback, create production records or implement a new fault/admin endpoint.

Each test declares a prerequisite gate and fails assertions independently. Missing fixtures, roles, configured provider, correct grants, branch diagnostics or a controlled fault fixture are **Blocked** with a concrete reason, not Pass. Zero rows for a required fixture are Blocked. `--list` is discovery and `tsc` is compilation, not runtime validation. Save case ID, actual deployed build, environment/profile, timestamps, sanitized request status and fixture IDs. Run one case from the IDE without depending on earlier tests or shell history.

API-only coverage cannot prove Desktop drag/drop, unloaded-card rendering, UIA redaction or Outlook context extraction. Do not simulate a handmade `windowContext` payload and call that a passing ContextProvider regression. In O05-100, API can prove the server draft updates; the older/unloaded card behavior additionally requires Desktop UI assistance. O05-98 similarly needs Desktop evidence for precise display wording.

Internal methods such as `list_items`, `count_records`, `search_passengers`, raw-store upserts, EF interceptors and graph backfill do not have dedicated LocalApi endpoints. Reach tools through the real chat/action flow; preserve the component/integration companion gates below. Playwright may coordinate a fixture and collect its report, but it cannot replace the method under test with a handwritten SQL/Cypher query.

## Environment and preflight

- Use the actual deployment baseURL. The committed dev listeners are HTTP localhost:5198 and HTTPS localhost:5199; do not assume HTTP5199. Read `/auth/mode` and authenticated `/auth/me` with existing fixture credentials. Chat writes need ChatWrite; history/answer logs need ChatRead; `/bench/rerank` needs RetrievalAdmin plus `Retrieval:RerankerTelemetry=true`. Preserve tokens/headers/cookies and credentials outside logs and code.
- Preflight actual build and active settings/provider/database. Local Git is evidence for analyzed source, not a deployed-server stamp. Start updated LocalApi to apply migrations before updated AgentHost. Corporate connections require direct Postgres or confirmed session-mode poolers.
- Use separate preconfigured profiles/baseURLs for flag-on/off, undeclared collections, ResponseLanguage, Swagger and fault arms. Do not globally restart/reconfigure a shared server during parallel tests. Mark fault tests serial on an isolated stack and restore faults/settings in `finally`/fixture teardown.
- Use a DB account authorized for the test fixture. PostgreSQL bigint IDs may be beyond JavaScript safe-integer range; compare strings/BigInt and use a bigint-aware transport if needed. Do not round rounded IDs back into requests. Normalize UTC timestamps/DateOnly and log client timezone. A browser context's permissions are not a proof of effective Corporate grants.
- Some existing .NET `[Fact]` live tests silently `return` when their gate is missing, yielding an apparent passed report. Require environment/connectivity/migrations before running and verify that fixture/assertions actually ran. A green report with a silent gate return is Blocked. `LAUNCHAI_TEST_POSTGRES` is used by queue/index/RLS/detection tests; some raw/retention/resilience tests instead use a source-defined local Postgres endpoint and create disposable DBs. Inspect each source before running. Neo4j gates differ too: use NEO4J_URI/USER/PASSWORD and the source-required opt-in, not default credentials copied into a report.
- No unconditional fixed sleep as evidence. Poll a bounded observable condition with an explicit failure reason: fixture ingest, persistence, state change or timestamped log event. For brief Postgres outages allow >180 s client deadline because retry delays and connection timeouts both contribute. A controlled fault hook is an environment fixture, with a deployment-specific contract supplied by the test operator; this document creates no pretend HTTP fault endpoint.

## Count and follow-up configuration

Merge only these keys into the isolated active LocalApi profile; preserve other settings and credentials, save originals and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

For O05-25/O05-37 use RecordCountsEnabled=false and [] collections. For O05-35 keep counts enabled but omit events from the configured list. For O05-40—43 enable `Retrieval:UnifiedAgentEnabled` and `Retrieval:UnifiedFollowUpEnabled`; set `SearchAgent:Unified:Provider=openai` and an existing working model. O05-42/43 specifically need the **search tool** provider on Responses (`tool_api=responses`), not just an OpenAI answer model.

All per-case JSON/parameter blocks below are part of the case data. Corporate allow-lists must come from confirmed effective grants for that user, not guessed from unrestricted counts. Count implementation scans shared :DataItem, not the private in-memory mailbox overlay. Use the same visible population in Cypher and the chat response, freeze data while comparing.

## HTTP contracts


Create a test-owned session:

```http
POST /chat/sessions
Authorization: Bearer <from-existing-auth-fixture>
Content-Type: application/json

{"title":"QA-OCT05 O05-26"}
```

Expect HTTP 201 and a session model with `id`. For each independent prompt/arm use a fresh session; use the same session for explicitly numbered follow-up sequences. Do not introduce `isAutomation=true` because it bypasses the intended agent route. Avoid synthetic session origins unless the project already uses them and confirms unchanged route behavior.

Preferred transport matches Desktop:

```http
POST /chat/stream
Authorization: Bearer <from-existing-auth-fixture>
Content-Type: application/json
Accept: text/event-stream

{"query":"<exact prompt from case>","sessionId":123456789,"retryLatest":false,"includeAnswerLog":true,"isAutomation":false}
```

Expect HTTP 200 with `text/event-stream`, then parse SSE semantically:

1. Normalize CRLF/LF; buffer chunks across partial frames. Parse `event:` and multiline `data:` fields. Do not infer success from HTTP 200.
2. Initial `session` event has `sessionId`, `userMessageId`, `assistantMessageId`, `answerRevision`, `createdAtUtc`.
3. Accumulate `data` JSON `token` values for message output. This server writes one `event: message` line before token frames; subsequent data-only frames may be standard unnamed `message` events. Handle both forms, plus status/model/citations/usage/redirect events.
4. Any `event: error` is a failed turn even when followed by `[DONE]`. Record a sanitized error and distinguish provider/infrastructure failure from an assertion failure.
5. Require `[DONE]` and absence of error. The marker precedes completion persistence in the controller: poll the test-owned assistant history row until status is Complete and the answer log is available. Do not use a fixed sleep as success evidence. Wait for persistence before sending the next follow-up.

Read persisted results / diagnostics:

```http
GET /chat/sessions/<SESSION_ID>/messages
GET /chat/messages/<ASSISTANT_MESSAGE_ID>/answer-log
```

Both need `ChatRead`. Answer-log `agent.steps[].toolName` and `toolArgsSummary` identify tools/summary arguments. `responseSource` and `redirect` can prove redirected follow-up. Tool summaries are not a guaranteed full JSON trace; if they omit needed parameters, use a sanitized server tool/provider trace and mark branch proof Blocked when unavailable. Raw COUNT blocks are not promised as a dedicated answer-log property; inspect captured tool output or answer-stage prompt on a diagnostic path where available. Do not invent `answerLog.countBlocks` assertions.

Optional non-streaming diagnostic transport:

```http
POST /chat
Content-Type: application/json

{"query":"<exact prompt>","sessionId":123456789,"includeAnswerLog":true,"isAutomation":false}
```

Needs `ChatWrite`; response contains `answer`, `citations`, `sessionId`, `userMessageId`, `assistantMessageId`, `createdAtUtc`, optional `answerLog` and `answerRevision`. Use the same assertions as the source case. For Desktop-path regression the main test should remain streaming.

## Count assertions

- Database snapshot is the oracle. Do not hard-code the changelog's 107/174 or accept a number equal only to retrieval limit/chunk count.
- Extract the number tied to the requested population, not any number in the prose (deck, dates, examples, citations). Support thousands separators and identify the total separately from shown examples. Retain human-readable evidence; exact prose phrasing is not required except fixed UI category strings.
- OR applies to repeated values of one label; different labels use AND. Equality is chosen per criterion across the metadata population, with token containment used only when that criterion has no equality hit. This is not numeric range comparison. O05-29 explicitly requires no exact `Port: Seward` anywhere in the visible collection.
- Buckets use the first carrying field line in document chunk order (`HAS_CHUNK.i`); one record counts once. Raw field buckets are capped at 100 before aliases are merged; `(other values)` and `(no value)` have different meanings. Check all relevant tails against the complete database distribution.
- Date limits apply to `createdAtUtc`: inclusive from, exclusive to. Preserve deployment-specific zoneless-date handling. Do not substitute the event date found in body text.
- `countOnly=true` legitimately returns no chunks/citations. A COUNT answer can pass without citations. Do not assert citations must be nonempty for count-only cases.
- O05-40 must prove ordinary follow-up execution; O05-41 must prove redirect. A correct answer on another route proves only answer correctness, not that branch.



## Paging, transport and diagnostics

O05-05: in a stable own-session fixture with at least six rows, sequentially call GET `/chat/sessions`, `?limit=2&offset=0`, `?limit=2&offset=2`, then keyset `?limit=2&beforeActivityUtc=<UTC>&beforeId=<ID>` using the last row of page1 (lastMessageUtc, or createdUtc when null). URL-encode the UTC parameter. Check activity desc then ID desc; no repeated IDs. limit0/offset-1/incomplete cursor each return400. Max supplied limit clamps at500; omitted limit preserves the legacy whole-list contract.

O05-06: GET `/chat/sessions/archived?limit=2&offset=0` then offset2, fixture >=3 archived rows. Archived order is updatedUtc desc, no overlaps. Invalid limit/offset return400.

O05-07: GET `/chat/sessions/<ownID>/messages`, then limit2 and limit2&before=<first-message-ID>. Limited results are newest N, returned chronologically; cursor refers to an own-session row. limit0/before0 return400 and a cursor from another session produces an empty page rather than resetting to newest messages. Fixture includes a cited answer/attachments; check ownership and no duplication.

O05-08: GET `/chat/sessions?limit=5` with Accept-Encoding:br. For raw compressed bytes use the project's raw HTTP transport if Playwright auto-decompresses; inspect Content-Encoding and decompress once, then validate JSON. Repeat with Accept-Encoding:identity for raw compact JSON. SSE and NDJSON must remain uncompressed so incremental flush is observable. Do not require formatted whitespace inside JSON string values to disappear.

O05-09: dedicated Production profile with Swagger disabled (404 for `/swagger` and `/swagger/v1/swagger.json`) versus Development or explicit `Swagger:Enabled=true`. For deployment-specific manual config use active `appsettings.client.local.json`, not a destructive replacement of default appsettings.

O05-19: POST `/bench/rerank`, body `{"query":"<seedText phrase from the case Cypher>","limit":10,"sources":["<selected source>"]}`. Expect200 with `chunks>0`, `dataItems`, `elapsedMs`. Environment has Hops3/RerankerTelemetry, accessible normal-ingest embedding/NEXT fixture and RetrievalAdmin. 404 means the feature gate is off; 401/403 missing auth. Compare isolated startup warning once, then repeat. `chunks=0` does not exercise neighbor expansion.

O05-20: timestamp search status SSE arrival and categorizer completion through the controlled trace fixture. UI-visible status before text is weaker evidence than status-before-classifier-completion. After a confirmed Direct decision, canceled internal search may not send a late search status after answer text starts.

O05-22/O05-82: GET `/chat/sessions?limit=2` under unchanged valid tokens. O05-22 deactivates the fixture user through an authorized existing IdP/SCIM/admin mechanism and requires refusal on the next request. O05-82 interleaves A/B own sessions/message reads and cross-owner attempts; do not require one universal unauthorized status if the endpoint uses not-found for ownership, but require no foreign content. Keep a test operator/fixture cleanup path to restore activation.

Logbook cases O05-84—88 use POST `/chat/stream` with the supplied /logbook-create or /logbook-update prompts. Observe draft SSE events and GET `/api/actions/<actionId>/drafts/<draftId>` using the emitted actionId, or GET `/api/actions/<actionId>/drafts?sessionId=<id>` to list that session's drafts. Match passenger UUID/apartment against the WorldCentral fixture and inspect draft fields/schema. Never call execute/confirm endpoints. For provider fixtures mirror the source endpoint `GET api/passengers?SearchQuery=<encoded-word>&PageSize=100&sortField=onBoardTo&isDesc=true`; do not use the connected Neo4j roster as the oracle for live passenger search. Model returnLimit is40. Source overflow has truncated=true and unknown exact totalMatched is omitted.

O05-96 checks answer-log config.categorizer provider/model/thinkingLevel only when that component actually ran; record any default override. O05-98 intentionally validates error handling, so the expected induced error can pass the test assertion but must never be recorded as a successfully completed chat turn. Anthropic provider SSE payloads for the three arms use `event:error` and `data:{"type":"error","error":{"type":"overloaded_error","message":"synthetic overload"}}`, or api_error/rate_limit_error, after valid initial provider frames. Full fixture format must match AnthropicLlmClient parsing in this checkout.

## Shared database setup and diagnostic queries



Corporate initial parameters (replace [] with confirmed effective grants):

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local-only parameters:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

```sql
SELECT id, email, status FROM auth."user"
WHERE lower(email) = lower('qa-oct05-user@example.test');

SELECT id, connector_id, display_name, enabled, access_policy,
       access_rules_json, owner_user_id, is_private
FROM ops.connector_instance WHERE connector_id = 'world-central'
ORDER BY id;

SELECT id, instance_id, scope_name, parent_scope_id, access_policy, access_rules_json
FROM ops.data_scope
WHERE instance_id IN (SELECT id FROM ops.connector_instance WHERE connector_id = 'world-central')
ORDER BY instance_id, id;

SELECT group_id, user_entity_id FROM ops.user_group_member
WHERE user_entity_id IN (SELECT id FROM auth."user" WHERE lower(email)=lower('qa-oct05-user@example.test'));
```

```cypher
MATCH (d:DataItem)
WHERE ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN d.source AS source, d.collectionId AS collection,
       d.instanceId AS instanceId, d.scopeId AS scopeId,
       count(DISTINCT d) AS records, min(d.createdAtUtc) AS firstTimestamp,
       max(d.createdAtUtc) AS lastTimestamp
ORDER BY source, collection, instanceId, scopeId;
```

Replace the numeric session ID with the test-owned session:

```sql
SELECT id, session_id, role, status, content,
       answer_log_json::jsonb -> 'routing' AS routing,
       answer_log_json::jsonb -> 'agent' -> 'steps' AS agent_steps,
       answer_log_json::jsonb -> 'redirect' AS redirect,
       answer_log_json::jsonb -> 'responseSource' AS response_source
FROM chat.message
WHERE session_id = 123456789
ORDER BY created_utc, id;
```



## API case inventory: exact steps and data

Each case below is an independent test entry. Multiple prompts are sent in order only for explicitly stated follow-up flows; otherwise use fresh sessions per arm. The final normal-turn result is persisted before sending a dependent follow-up. These are implementation instructions, not claims of completed tests.

### O05-05 — Session list API: limit, offset, and cursor

Source: 8436eebe. Mode: api.

Prerequisites: Authenticated ChatRead user with at least six conversations; IDs and activity timestamps are known.

1. Action: Call GET /chat/sessions, then GET /chat/sessions?limit=2&offset=0 and GET /chat/sessions?limit=2&offset=2.

   Expected: Without limit, all accessible sessions are returned; pages contain at most two rows, follow latest activity, and do not overlap.

2. Action: Using the final row of page one, call GET /chat/sessions?limit=2&beforeActivityUtc=<UTC>&beforeId=<ID>.

   Expected: The page contains only sessions older than the cursor, without duplicate IDs. Use lastMessageUtc, or createdUtc when it is null.

3. Action: Call limit=0, offset=-1, and a cursor with only one of its two parameters.

   Expected: Each invalid request returns HTTP 400.

PostgreSQL:

```sql
SELECT id, owner_id, title, created_utc, updated_utc, last_message_utc,
       archived, deleted
FROM chat.session WHERE owner_id = '<TEST_OWNER_ID>' AND NOT deleted
ORDER BY COALESCE(last_message_utc, created_utc) DESC, id DESC LIMIT 60;
```

### O05-06 — Archived sessions API returns pages

Source: 8436eebe. Mode: api.

Prerequisites: The user has at least three archived conversations and ChatRead.

1. Action: Call GET /chat/sessions/archived?limit=2&offset=0 and offset=2.

   Expected: The first page has two rows; pages do not overlap and archived conversations are ordered by updatedUtc descending.

2. Action: Call with limit=0 and offset=-1.

   Expected: Both requests return HTTP 400.

### O05-07 — Message API: pages, citations, and invalid cursor

Source: 52090684. Mode: api.

Prerequisites: An owned session has at least five messages and one answer with a citation; ChatRead is granted.

1. Action: Call GET /chat/sessions/<ID>/messages without parameters and with ?limit=2.

   Expected: Without limit, the whole conversation returns; with limit, the newest two messages return oldest-first. Citations do not duplicate messages.

2. Action: Take the first message ID and call ?limit=2&before=<MESSAGE_ID>.

   Expected: Two older messages return without overlap; available citations and attachments belong to the correct message.

3. Action: Call ?before=0, ?limit=0, and ?before=<ID_FROM_ANOTHER_SESSION>.

   Expected: The first two return HTTP 400; a foreign cursor does not reset paging to the newest messages (empty list).

PostgreSQL:

```sql
SELECT id, session_id, role, created_utc, status,
       (answer_log_json IS NOT NULL) AS has_answer_log
FROM chat.message WHERE session_id = <SESSION_ID>
ORDER BY created_utc DESC, id DESC LIMIT 60;
```

### O05-08 — HTTP compression and compact JSON

Source: 8436eebe. Mode: api.

Prerequisites: Updated LocalApi is running; ChatRead is granted.

1. Action: GET /chat/sessions?limit=5 with Accept-Encoding: br; capture headers and raw body without automatic decompression.

   Expected: HTTP 200, Content-Encoding: br; the decompressed body is a JSON array of at most five rows.

2. Action: Repeat without Accept-Encoding and inspect the raw body.

   Expected: Content-Encoding is absent; JSON is compact without pretty-print indentation between properties.

### O05-09 — Swagger is served only when enabled

Source: PR 360 / 1679bb1f. Mode: api.

Prerequisites: Two LocalApi runs: Production without Swagger:Enabled; Development or Production with Swagger:Enabled=true.

1. Action: In Production without the flag, GET /swagger and /swagger/v1/swagger.json.

   Expected: Swagger UI and schema are not served (HTTP 404).

2. Action: Run Development or set Swagger:Enabled=true and repeat.

   Expected: UI and schema are available; startup log states Swagger enabled.

### O05-19 — Search remains responsive with more than two configured hops

Source: 74a5d2f5. Mode: api.

Prerequisites: An admin-accessible, normally ingested document has at least three Chunk nodes linked by NEXT. LocalApi has Retrieval:Hops=3 and Retrieval:RerankerTelemetry=true, has been restarted, and a RetrievalAdmin credential and LocalApi log are available. The O05-18 chunks lack links and embeddings. If the discovery query finds no accessible fixture, synchronize a suitable document through a connector and mark the case Blocked until then.

1. Action: Run the Neo4j discovery query in Test data. Select a row from an accessible connector; use its source and a distinctive phrase from seedText.

   Expected: The document has a Chunk with an embedding and a two-edge NEXT chain. The source and instanceId identify the fixture.

2. Action: Send POST /bench/rerank using this plan API handoff contract, with the selected document source and seedText phrase. Record elapsed time and inspect LocalApi logs.

   Expected: HTTP 200, chunks > 0, and the request completes without stalling. The LocalApi log emits once: Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops. HTTP 404 means telemetry is off; 401/403 means no access; chunks=0 means expansion was not exercised.

3. Action: Repeat the same POST without restarting LocalApi.

   Expected: The request completes again with chunks > 0, and the hop-cap warning is not emitted on every request.

Neo4j:

```cypher
MATCH (d:DataItem)-[:HAS_CHUNK]->(seed:Chunk)-[:NEXT]->(middle:Chunk)-[:NEXT]->(twoHop:Chunk)
WHERE seed.embedding IS NOT NULL
  AND trim(coalesce(seed.text, '')) <> ''
  AND trim(coalesce(twoHop.text, '')) <> ''
  AND d.title IS NOT NULL
RETURN d.source AS source, d.instanceId AS instanceId, d.title AS title,
       left(seed.text, 120) AS seedText,
       left(twoHop.text, 120) AS twoHopText
LIMIT 10;
```

### O05-20 — Search progress appears before classification completes

Source: 81ca2815. Mode: manual.

Prerequisites: Retrieval:UnifiedAgentEnabled is enabled; the client displays SSE statuses; QA30-INGEST.txt is indexed and accessible. Run two separate requests in sequence: send the second only after the first answer completes. Exact ordering additionally requires timestamped SSE/categorizer trace; the API variant is in the handoff.

1. Action: Open a new chat. Send "Find QA30-INGEST.txt and summarize its control phrase." Watch the status while the answer is being generated; wait for the complete answer.

   Expected: During retrieval, before answer text, a search-tool status appears ("Searching your records..." or "Looking up records...", depending on the chosen tool). The answer completes. The UI alone cannot prove that classification was still pending when the status arrived; exact ordering needs SSE and categorizer completion timestamps or a controlled test.

2. Action: After the first answer completes, send "What is 2 + 2?" as a separate message (a new chat is also fine). Watch the status during the request and after answer text starts. Check the log to confirm that this request took the Direct route.

   Expected: The direct answer completes. No late search status from the cancelled internal search loop appears after direct answer text starts. A search status before the Direct decision is allowed. If this query does not route Direct, this step is unverified; retry with a question that routes Direct.

Prompt 1, separate message:

```text
Find QA30-INGEST.txt and summarize its control phrase.
```

Prompt 2, separate message:

```text
What is 2 + 2?
```

### O05-22 — Deactivated SSO user loses access on next request

Source: f64d1abe. Mode: api.

Prerequisites: Isolated Corporate environment with a test SSO user, valid token, and IdP admin.

1. Action: Make several authorized GET /chat/sessions calls with one token.

   Expected: Requests succeed; roles/groups remain consistent.

2. Action: Deactivate the user in IdP/SCIM and repeat using the same token.

   Expected: The next request is denied under the active policy; claim-sync caching does not preserve access.

### O05-25 — Counts disabled: ordinary listing and honest completeness

Source: PR 386. Mode: manual.

Prerequisites: On a separate LocalApi profile omit RecordCountsEnabled and StructuredFieldCollections or set false and []; restart LocalApi. More than 25 apartments are visible. The database query uses the same access rights. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the database query. In a new chat send the five-example prompt, then the count prompt.

   Expected: Ordinary listing works without errors caused by new parameters; examples belong to apartments.

2. Action: Compare the count answer with the database total; save the answer and available diagnostics.

   Expected: No new COUNT block or extended countOnly catalog appears. Without an exhaustive count the answer describes found records and incomplete coverage. A capped result of 25 must not be called the exact total. The changelog documents a known flag-off wording problem; reproducing it is Fail, not Blocked.

Prompt 1, separate message:

```text
@include:world-central Show five apartments from the apartments collection, without any date filter.
```

Prompt 2, separate message:

```text
@include:world-central How many apartments are there in the apartments collection in total? Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": false,
    "StructuredFieldCollections": []
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

### O05-26 — Exact total beyond retrieval limits without chunk duplication

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. More than 25 apartments are visible; at least one record has multiple chunks. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run both queries; record N and confirm N>25 and a multi-chunk record exists.

   Expected: The fixture is suitable; no multi-chunk record means the duplication check is Blocked.

2. Action: Send the supplied prompt in a new chat. Compare the answer with the database.

   Expected: The answer states exactly N, without approximately or a 25/100 cap; each record is counted once. Count-only may have zero citations/chunks; this is not an error or missing data.

Prompt 1, separate message:

```text
@include:world-central How many apartments are there in the apartments collection in total? Count every record visible to me, without any date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j multi-chunk fixture:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
WITH d, count(c) AS chunks WHERE chunks > 1
RETURN d.externalId, d.title, chunks ORDER BY chunks DESC LIMIT 10;
```

### O05-27 — OR within one field and AND across different fields

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Stored field labels are exactly Bedrooms and Deck; values 2, 3 and 7 exist. Check the vocabulary. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Check the vocabulary and run the query for Bedrooms 2 or 3 together with Deck 7; record N.

   Expected: Values exist and N>0. If Deck is stored differently, adapt the full label/value in both prompt and query and record the substitution.

2. Action: Send the supplied prompt in a new chat and compare the total.

   Expected: The count equals N: (Bedrooms=2 OR Bedrooms=3) AND Deck=7. Other decks and bedroom values are excluded; duplicate records are not summed.

Prompt 1, separate message:

```text
@include:world-central How many apartments in the apartments collection match these fields: Bedrooms: 2; Bedrooms: 3; Deck: 7? Repeated Bedrooms values mean OR; Deck is an additional AND filter. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j field vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["2", "3"]
    RETURN 1
  }
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'deck'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["7"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-28 — Five listed examples do not replace the exact total

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. More than five records have Bedrooms: 2. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the query and record N>5. In a new chat ask for five examples and the full total.

   Expected: The answer separates exact total N from the five displayed examples.

2. Action: Open each displayed source and check Bedrooms: 2.

   Expected: Five distinct records are shown and each satisfies the filter; sources do not contain other bedroom values. Five is not reported as the total.

Prompt 1, separate message:

```text
@include:world-central In the apartments collection, how many records have Bedrooms: 2? State the exact total and show only five examples. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["2"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-29 — Numeric filter combined with text fallback

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Special apartments fixture has Bedrooms: 2 and Port: Seward, Alaska, with no exact Port: Seward anywhere in the same visible collection. This tests the mechanism and does not assume real apartments have Port. Missing fields mean Blocked; do not add them to production data. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Check the Port vocabulary and both counters: exact Seward must be zero and mixed must be N>0.

   Expected: The fixture actually requires token match only for Port.

2. Action: Send the supplied prompt in a new chat and compare the total.

   Expected: The answer is N rather than an incorrect zero. If a basis is shown, Port is identified as a word/token match and Bedrooms remains exactly 2. Bedrooms: 12 records are excluded.

Prompt 1, separate message:

```text
@include:world-central How many apartments in the apartments collection match Bedrooms: 2; Port: Seward? Use the stored field lines and state if the port value required a word match. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j Port vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
WHERE toLower(label) = 'port'
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j exact Port:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'port'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["seward"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j mixed expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["2"]
    RETURN 1
  }
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'port'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) CONTAINS 'seward'
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-30 — FA and Fitness Activity value aliases

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events contain both Type: FA and Type: Fitness Activity. ValueAliases maps Type / FA to Fitness Activity. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Check the Type vocabulary and the combined count of both values. In a new chat ask about Fitness Activity.

   Expected: Total N includes FA and the full label; neither spelling is omitted.

2. Action: Ask for the breakdown in a separate new chat and compare with the complete vocabulary.

   Expected: FA is merged into Fitness Activity as one bucket containing both counts; other values are preserved. This check requires at most 100 distinct raw Type values.

Prompt 1, separate message:

```text
@include:world-central How many records in the events collection have Type: Fitness Activity, including its configured alias FA? Do not apply a date filter.
```

Prompt 2, separate message:

```text
@include:world-central Count all records in the events collection and break them down by the Type field. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j Type vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
WHERE toLower(label) = 'type'
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j alias expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'type'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["fa", "fitness activity"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-31 — Bedrooms distribution and a separate no-value bucket

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Bedrooms/Deck exist and Bedrooms has at most 100 distinct values. Records without Bedrooms are required to check the missing-value tail. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the total count and distribution query; record all buckets and their sum.

   Expected: The distribution sum equals the total; multi-chunk records are not duplicated.

2. Action: Send the supplied prompt in a new chat and compare every bucket.

   Expected: Every bucket equals the query result; (no value) contains only records with no Bedrooms field. If none exist, check the main distribution and mark the no-value subcheck Blocked.

Prompt 1, separate message:

```text
@include:world-central Count every record in the apartments collection and give the full breakdown by Bedrooms, including records with no Bedrooms field. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j distribution:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
CALL {
  WITH d
  OPTIONAL MATCH (d)-[h:HAS_CHUNK]->(c:Chunk)
  WITH c, h ORDER BY h.i ASC
  UNWIND split(coalesce(c.text, ''), '\n') AS line
  WITH trim(line) AS line
  WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
  RETURN head(collect(trim(substring(line, size(split(line, ':')[0]) + 1)))) AS value
}
RETURN coalesce(value, '(no value)') AS value, count(DISTINCT d) AS records
ORDER BY records DESC, value;
```

### O05-32 — Ambiguous Status does not produce a blended exact total

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events have at least two full labels ending in Status that contain Cancelled; there is no exact standalone Status label that unambiguously answers the question. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the vocabulary query. In two separate new chats send the ambiguous filter and grouping prompts.

   Expected: The answer requests a full label or names candidate fields. It does not assert a blended Booking/Publishing/Passenger/Program Status total as exact.

2. Action: Send the clarified Booking Status prompt in a new chat and compare with its separate count.

   Expected: Only Booking Status: Cancelled is counted. If the agent resolved ambiguity itself, diagnostics must identify the concrete field; an unexplained choice is not a pass.

Prompt 1, separate message:

```text
@include:world-central How many records in the events collection have Status: Cancelled? Do not apply a date filter.
```

Prompt 2, separate message:

```text
@include:world-central Count the events collection and break it down by Status. Do not apply a date filter.
```

Prompt 3, separate message:

```text
@include:world-central How many records in the events collection have Booking Status: Cancelled? Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j Booking Status total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'booking status'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["cancelled"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-33 — Absent field and value stored under another label

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events contain Nation: Indonesia and no Port value Indonesia. The first part requires apartments to have no QAAbsentField label. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the apartments/events vocabulary queries. In a new chat send the QAAbsentField prompt.

   Expected: The answer explains that the field is absent and offers actual labels or clarification; it does not present zero as proven absence of records with that attribute.

2. Action: In another new chat send the Port: Indonesia prompt. Compare with the Nation count.

   Expected: The answer explains that Indonesia is stored under Nation and corrects the filter or requests clarification. Any resulting total equals the Nation count, rather than zero from the wrong Port filter.

Prompt 1, separate message:

```text
@include:world-central How many apartments in the apartments collection have QAAbsentField: Open? Explain which stored field supports the answer. Do not apply a date filter.
```

Prompt 2, separate message:

```text
@include:world-central How many records in the events collection have Port: Indonesia? Check the actual field label in the records before stating the total. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j apartments vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j events vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j Nation total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'nation'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["indonesia"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-34 — A genuine zero explains the values the field contains

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. apartments have Bedrooms, but neither exact value 99 nor a text value matching 99. The population is nonempty. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the vocabulary and Bedrooms: 99 count; confirm zero and that the field exists.

   Expected: Zero refers to a missing value of an existing field, rather than an empty collection or absent label.

2. Action: Send the supplied prompt in a new chat.

   Expected: The answer reports zero for Bedrooms: 99 and explains actual Bedrooms values from the vocabulary. It does not claim the entire collection is empty or invent Bedrooms: 99 records.

Prompt 1, separate message:

```text
@include:world-central How many apartments in the apartments collection have Bedrooms: 99? If none match, explain which Bedrooms values the records actually have. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j field vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
WHERE toLower(label) = 'bedrooms'
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

Neo4j zero total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["99"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-35 — Undeclared collections refuse exact field operations

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. On a separate profile remove only events from StructuredFieldCollections; keep world-central and apartments. Restart LocalApi. events actually contain Type: FA/Fitness Activity. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Save the original setting. Apply the profile without events and send the prompt in a new chat.

   Expected: Retrieval does not crash. The answer explains that exact field counts are unavailable for an undeclared collection or explicitly uses a limited enumeration without claiming completeness.

2. Action: Restore the original collection list and restart LocalApi.

   Expected: The setting is restored; the metadata total of all events is not presented as the exact Type-filtered total.

Prompt 1, separate message:

```text
@include:world-central How many records in the events collection have Type: Fitness Activity? I need an exact total, not a sample. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j Type vocabulary:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
UNWIND split(c.text, '\n') AS line
WITH d, trim(line) AS line WHERE line CONTAINS ':'
WITH d, trim(split(line, ':')[0]) AS label,
     trim(substring(line, size(split(line, ':')[0]) + 1)) AS value
WHERE toLower(label) = 'type'
RETURN label, value, count(DISTINCT d) AS records
ORDER BY label, records DESC, value;
```

### O05-36 — Date window filters record metadata

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Visible events have createdAtUtc values both inside and outside September 2026; an Event Date body field is not createdAtUtc metadata. For zoneless sources compare literal UTC as configured. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the total and September queries; record Nsept and Nall and confirm 0<Nsept<Nall.

   Expected: The fixture distinguishes the window from the whole collection.

2. Action: Send the supplied prompt in a new chat and compare the count.

   Expected: The answer is Nsept. fromDate is inclusive and toDate exclusive. The basis is the record createdAtUtc timestamp, not dates of programs/events inside its text.

Prompt 1, separate message:

```text
@include:world-central How many records in the events collection have their own record timestamp from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive? Use the metadata createdAtUtc, not an event date written in the body.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j all events:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September events:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

### O05-37 — authorEmail is honored even with counts disabled

Source: PR 386. Mode: manual.

Prerequisites: Separate profile with RecordCountsEnabled=false. A visible apartments collection has two distinct authors including qa-oct05-author@example.test. If another source/collection has real authors, replace source/collection/email in both queries and the prompt. No authors means Blocked. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Find the fixture with the query and set Neo4j authorEmail and authorEntityIds parameters. Use resolved entityIds when the author can be resolved; otherwise use []. Run the count.

   Expected: Author records exist, and other authors have records for the exclusion check.

2. Action: On the counts-disabled profile send the prompt in a new chat; check the author of every source.

   Expected: Only records by the requested author are listed. Other authors do not appear in list_items. An empty answer for a nonempty count or ignored authorEmail is Fail. Restore the profile.

Prompt 1, separate message:

```text
@include:world-central Show the latest five records in the apartments collection authored by qa-oct05-author@example.test. Use authorEmail and do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": false,
    "StructuredFieldCollections": []
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j author fixture:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
OPTIONAL MATCH (d)-[:AUTHORED_BY]->(a:Entity)
RETURN d.externalId, d.title, d.authorEmail, d.authorDisplay, d.authorUsername, collect(DISTINCT a.entityId) AS authorEntityIds
LIMIT 40;
```

Neo4j author expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND (EXISTS { MATCH (d)-[:AUTHORED_BY]->(a:Entity) WHERE a.entityId IN $authorEntityIds RETURN 1 }
    OR (size($authorEntityIds) = 0 AND (toLower(coalesce(d.authorEmail,'')) CONTAINS toLower($authorEmail)
      OR toLower(coalesce(d.authorDisplay,'')) CONTAINS toLower($authorEmail)
      OR toLower(coalesce(d.authorUsername,'')) CONTAINS toLower($authorEmail))))
RETURN count(DISTINCT d) AS expected_total;
```

### O05-38 — Counts respect instance and scope grants

Source: PR 386; PR 382 / 88bad44b. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Corporate users A/B have different grants to shared world-central instance/scope. A-only and shared records exist. Each user has confirmed allowedInstanceIds/allowedScopeIds/UserEntityId. Use the same data snapshot. This does not validate counts of private in-memory mail. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the total count with A parameters, then B parameters; record NA and NB and confirm they differ.

   Expected: Expected totals use the exact access scope of those users; unknown allow-lists mean Blocked.

2. Action: Sign in as A and B in separate sessions. Send the same prompt as each user and compare answers.

   Expected: A receives NA and B receives NB. B sees no titles/examples of inaccessible records. An unrestricted admin database count is not used as B expected result.

Prompt 1, separate message:

```text
@include:world-central How many apartments in the apartments collection are visible to me in total? Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j per-user total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

### O05-39 — More than 100 values: other values differs from no value

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. logbooks have more than 100 distinct Port values and records with no Port; logbooks is declared. The query uses the first Port field in HAS_CHUNK.i order. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the full distribution; separately record (no value), the first 100 non-null buckets ordered by records DESC / value ASC, and the remainder sum.

   Expected: There are more than 100 populated values; the others tail is positive and missing values are separate.

2. Action: Send the supplied prompt in a new chat. Compare the total, both tails and listed buckets.

   Expected: Records with rare populated Port values belong to (other values), not (no value). Both tails equal the database, and listed buckets plus tails equal total. The model may shorten the display, but must not merge the tails; inspect available diagnostics for the complete output.

Prompt 1, separate message:

```text
@include:world-central Count every record in the logbooks collection and break the result down by Port. State separate counts for other values outside the displayed breakdown and records with no Port field. Do not apply a date filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ]
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j logbooks total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'logbooks'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j full Port distribution:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'logbooks'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
CALL {
  WITH d
  OPTIONAL MATCH (d)-[h:HAS_CHUNK]->(c:Chunk)
  WITH c, h ORDER BY h.i ASC
  UNWIND split(coalesce(c.text, ''), '\n') AS line
  WITH trim(line) AS line
  WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'port'
  RETURN head(collect(trim(substring(line, size(split(line, ':')[0]) + 1)))) AS value
}
RETURN coalesce(value, '(no value)') AS value, count(DISTINCT d) AS records
ORDER BY records DESC, value;
```

### O05-40 — COUNT reaches the answer on an ordinary follow-up

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true. Bedrooms 2/3 and Deck 7 exist. The first turn must return records/carry-forward, rather than only a number. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the N query for Bedrooms 2/3 and Deck 7. In a new chat send the first prompt and wait for a complete answer with sources.

   Expected: The records establish apartments carry-forward context.

2. Action: Send the second prompt in the same chat; compare N and available follow_up diagnostics.

   Expected: The answer uses full N for the original Bedrooms 2/3 restriction plus Deck 7, rather than only five prior sources. Zero count-only chunks do not force web retrieval. If only a fresh search ran, the ordinary-follow-up branch remains Blocked.

Prompt 1, separate message:

```text
@include:world-central Show five apartments in the apartments collection with Bedrooms: 2 or Bedrooms: 3. Do not apply a date filter.
```

Prompt 2, separate message:

```text
And how many of those have Deck: 7 in total? Count all matching records, not just the five examples.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ],
    "UnifiedAgentEnabled": true,
    "UnifiedFollowUpEnabled": true
  },
  "SearchAgent": {
    "Unified": {
      "Provider": "openai",
      "Model": "<existing-working-model>"
    }
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["2", "3"]
    RETURN 1
  }
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'deck'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["7"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

### O05-41 — COUNT survives a follow-up redirect to wider search

Source: PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Unified follow-up is enabled. Visible apartments have Bedrooms: 2. A port context exists. Branch coverage requires responseSource=search:redirected-followup or redirect diagnostics; absence is not proof of this branch. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the Bedrooms: 2 count. In a new chat send the port-visits prompt and wait for an answer with sources.

   Expected: Carry-forward exists for a different collection.

2. Action: Send the second prompt in the same chat; check redirect diagnostics and the total.

   Expected: When redirected, the answer equals the fresh Bedrooms: 2 count and preserves COUNT notes. Old port context does not filter apartments. Without a redirect the answer can be checked, but redirect coverage is Blocked.

Prompt 1, separate message:

```text
@include:world-central Show five records from the port-visits collection for September 2026, with their stored record timestamps.
```

Prompt 2, separate message:

```text
Now switch to a different topic: how many records in the apartments collection have Bedrooms: 2? Search the whole apartments collection, without any date filter or port filter.
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ],
    "UnifiedAgentEnabled": true,
    "UnifiedFollowUpEnabled": true
  },
  "SearchAgent": {
    "Unified": {
      "Provider": "openai",
      "Model": "<existing-working-model>"
    }
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j apartments expected total:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND EXISTS {
    MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
    UNWIND split(c.text, '\n') AS line
    WITH trim(line) AS line
    WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = 'bedrooms'
      AND toLower(trim(substring(line, size(split(line, ':')[0]) + 1))) IN ["2"]
    RETURN 1
  }
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j port-visits fixture:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'port-visits'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

### O05-42 — A new topic does not inherit an old date window

Source: PR 393; PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. For PR 393 set UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true; SearchAgent:Unified:Provider=openai with an already configured working OpenAI model; confirm tool_api=responses via server diagnostics. Selecting only the Desktop answer model is insufficient. port-visits have window records and apartments have records outside it. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run the all-apartments and September-apartments counts; they must differ. In a new chat send the first three prompts sequentially.

   Expected: The conversation accumulates a restricted period context with real records. Wait for each answer before the next prompt.

2. Action: Send the fourth apartments prompt in the same chat. Compare the answer and tool arguments with the full population.

   Expected: The answer covers all apartments without inherited fromDate/toDate. Unneeded dates are semantically null/absent on the Responses path, not September values. Any count equals the all-record total. A provider error is an environment failure, not evidence that the fix works.

Prompt 1, separate message:

```text
@include:world-central Show five port-visits records whose own record timestamp is from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive.
```

Prompt 2, separate message:

```text
What ports are represented in those records?
```

Prompt 3, separate message:

```text
Show two more port-visits records from that same record timestamp window.
```

Prompt 4, separate message:

```text
Now a different topic: how many apartments are there in the apartments collection in total?
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ],
    "UnifiedAgentEnabled": true,
    "UnifiedFollowUpEnabled": true
  },
  "SearchAgent": {
    "Unified": {
      "Provider": "openai",
      "Model": "<existing-working-model>"
    }
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j all apartments:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September apartments:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September port-visits:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'port-visits'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

### O05-43 — An explicit reference to the previous period preserves dates

Source: PR 393; PR 386. Mode: manual.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. For PR 393 set UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true; SearchAgent:Unified:Provider=openai with an already configured working OpenAI model; confirm tool_api=responses via server diagnostics. Selecting only the Desktop answer model is insufficient. port-visits have window records and apartments have records outside it. events have timestamps inside and outside the window. Shared prerequisites: compare only shared :DataItem, identical confirmed effective grants and a stable population. Corporate: replace [] with the test user effective instance/scope IDs and userEntityId with auth.user.id; null allow-lists are Local-only. Unknown grants or missing required fields are Blocked. Apply only the correct edition parameter block; merge supplied JSON into the active profile, preserve unrelated settings and restart.

1. Action: Run all-events and September-events counts; confirm different totals. In a new chat send the first prompt.

   Expected: A completed answer establishes the explicit timestamp window.

2. Action: Send the same-period follow-up in the same chat. Check tool dates and the total.

   Expected: fromDate=2026-09-01T00:00:00Z and toDate=2026-10-01T00:00:00Z are retained and the count is Nsept. Nullable parameters do not remove required date context. Nall is not returned.

Prompt 1, separate message:

```text
@include:world-central Show five records in the events collection whose own record timestamp is from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive.
```

Prompt 2, separate message:

```text
And how many records in the events collection are there in total for that same record timestamp period?
```

LocalApi JSON: merge, save original settings and restart:

```json
{
  "Retrieval": {
    "RecordCountsEnabled": true,
    "StructuredFieldCollections": [
      {
        "Source": "world-central",
        "Collections": [
          "apartments",
          "events",
          "port-visits",
          "logbooks"
        ],
        "ValueAliases": {
          "Type": {
            "FA": "Fitness Activity",
            "DE": "Destination Experience"
          }
        }
      }
    ],
    "UnifiedAgentEnabled": true,
    "UnifiedFollowUpEnabled": true
  },
  "SearchAgent": {
    "Unified": {
      "Provider": "openai",
      "Model": "<existing-working-model>"
    }
  }
}
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j all events:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September events:

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

### O05-53 — File aliases distinguish desktop files and server file-system

Source: PR 319 / 7ee7be69. Mode: manual.

Prerequisites: Both local-files (desktop) and file-system (server) are connected. Indexed QA-OCT05-LOCAL.txt contains amber desktop 505; QA-OCT05-SERVER.txt contains violet server 505. Connector IDs match the environment.

1. Action: Send the first three prompts in separate new chats. Inspect answers and sources/tool trace.

   Expected: include: files allows both file sources; include: local-files only desktop; include: server only file-system. The correct control phrase is found without Unknown source.

2. Action: Send the fourth prompt with a space after the colon. In a profile without local-files send the second prompt.

   Expected: A space does not prevent a connected source directive from resolving. Missing local-files reports not connected rather than unknown. Standalone @local still means ForceLocal.

Prompt 1, separate message:

```text
include:files What exact control phrases are in QA-OCT05-LOCAL.txt and QA-OCT05-SERVER.txt?
```

Prompt 2, separate message:

```text
include:local-files What exact control phrase is in QA-OCT05-LOCAL.txt?
```

Prompt 3, separate message:

```text
include:server What exact control phrase is in QA-OCT05-SERVER.txt?
```

Prompt 4, separate message:

```text
include: local-files What exact control phrase is in QA-OCT05-LOCAL.txt?
```

### O05-54 — Roster and passenger descriptors include apartments

Source: PR 379 / 880470cd. Mode: manual.

Prerequisites: Accessible synced WorldCentral persons-passengers test fixtures: QA OctFive Resident type R apartment 705 current stay includes the test day; QA OctFive Guest type G apartment 706 future stay. Do not modify unrelated real records.

1. Action: Run normal WorldCentral sync after preparing fixture apartments; execute the supplied roster/descriptor Cypher.

   Expected: Indexed text associates 705 with the resident and 706 with the guest; multiple apartments are slash-separated in one identity group. Unknown apartments are not fabricated.

2. Action: Send the prompt in a new chat and compare with source fixtures and the indexed text.

   Expected: The answer associates each person with the correct apartment and distinguishes current/future stays. A roster scheduled stay does not alone prove physical presence.

Prompt 1, separate message:

```text
Using World Central records, state the apartment and recorded onboard status of QA OctFive Resident and QA OctFive Guest. Distinguish future bookings from confirmed presence.
```

Corporate parameters: replace empty grants with confirmed effective grants:

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Local mode parameters only:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct05-author@example.test", "authorEntityIds": []}
```

Neo4j fixture texts:

```cypher
MATCH (d:DataItem)-[:HAS_CHUNK]->(c:Chunk)
WHERE d.source='world-central'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
    AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
    OR ($userEntityId IS NOT NULL AND d.ownerId=$userEntityId))
  AND (d.title='Onboard Roster (Sailing List)' OR c.text CONTAINS 'QA OctFive')
RETURN d.title, d.collectionId, c.text ORDER BY d.title;
```

### O05-55 — American English in ordinary answers and action drafts

Source: PR 380 / 5207b960. Mode: manual.

Prerequisites: LocalApi Prompting:ResponseLanguage=American English. Working OpenAI, Anthropic and Google answer models are available; check each. /logbook-create is enabled with valid QA OctFive Resident/service/date fixtures. Do not confirm the draft.

1. Action: For each answer model send the first prompt three times in fresh chats. Inspect spellings in the edited prose.

   Expected: Edited prose uses organized, colorful, center and recognized. Model/trace evidence confirms the provider; each unavailable provider is separately Blocked.

2. Action: Send the /logbook-create prompt with the same British-spelled description and answer required clarifications using test fixtures.

   Expected: The Logbook draft uses American spellings with the correct passenger/service and is not submitted to WorldCentral.

Prompt 1, separate message:

```text
Polish this sentence in English without changing its meaning: We organised a colourful welcome in the centre and recognised every guest.
```

Prompt 2, separate message:

```text
/logbook-create Draft only for QA OctFive Resident: We organised a colourful welcome in the centre and recognised every guest. Ask for any required service or date. Do not submit the entry.
```

### O05-56 — British override, other languages and exact quotations

Source: PR 380 / 5207b960. Mode: manual.

Prerequisites: An isolated LocalApi profile can be restarted safely; save original settings. Indexed QA-OCT05-QUOTE email contains exactly The colourful centre recognised the guest.

1. Action: Set Prompting:ResponseLanguage=British English in the active client override, restart LocalApi and send the first prompt.

   Expected: The answer uses organised, colourful, centre, recognised. Repeat with a blank setting: trace omits the house-language instruction; blank mode guarantees no particular dialect.

2. Action: Restore American English, restart and send the remaining three prompts in separate chats.

   Expected: Spanish remains Spanish and the German translation is German. The quotation, Colourful Centre, path and code identifier are preserved character for character.

Prompt 1, separate message:

```text
Polish in English: We organized a colorful welcome in the center and recognized every guest.
```

Prompt 2, separate message:

```text
Responde en español: describe en una frase qué es una biblioteca.
```

Prompt 3, separate message:

```text
Translate into German: The library opens at nine.
```

Prompt 4, separate message:

```text
Quote QA-OCT05-QUOTE word for word. Also reproduce exactly these identifiers: Colourful Centre; C:\colourful\centre.txt; recognised_colour.
```

### O05-57 — OpenAI public price estimates without blank placeholders

Source: d55c407c. Mode: manual.

Prerequisites: Working OpenAI answer model and web search. Connected QA-OCT05-TRAVEL record names Seattle but contains no hotel names/prices. QA-OCT05-drop.txt is independently indexed.

1. Action: Send the hotel prompt and inspect public-field completeness and approximate-price labels.

   Expected: No ___, [rate] or to be confirmed price placeholders; approximate prices/estimates include a clear currency. Private-record facts are not invented; a particular live price is not a fixed oracle. Require web status only when trace confirms web invocation.

2. Action: In another chat ask for the file control phrase. Repeat the hotel prompt on an available Anthropic answer model.

   Expected: The connected-only answer gives coral triangle 505. Anthropic remains functional and its trace does not include the OpenAI-specific system prompt.

Prompt 1, separate message:

```text
Using QA-OCT05-TRAVEL for my destination, suggest three hotels nearby. Include each address, public website and approximate average nightly rate with currency. Mark estimates; do not leave blank placeholders.
```

Prompt 2, separate message:

```text
What exact control phrase is in QA-OCT05-drop.txt? Answer only from that connected file.
```

### O05-59 — A dead IMAP session preserves the imported prefix

Source: PR 330 / b540c6da. Mode: hybrid.

Prerequisites: An isolated fake IMAP/network-proxy environment can kill a session after part of a UID slice has ingested. Preserve a baseline cursor and prepare new control mail. API automation needs an environment fault fixture. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: During backfill kill the session through the fixture after confirmed ingestion of initial mail. Inspect version/ingested_utc and checkpoint diagnostics without publishing the opaque cursor.

   Expected: The processed prefix remains stored; the dead session aborts the current walk instead of being reused for every following UID.

2. Action: Restore IMAP, wait for the next run and verify all control mail. Repeat with AgentHost restart between runs.

   Expected: The walk resumes from a safe checkpoint and drains; control mail is not lost. Prefix/resume trace is required; chat presence alone does not prove cursor correctness.

Prompt 1, separate message:

```text
Find all emails whose subject starts with QA-OCT05-IMAP and list their control phrases.
```

PostgreSQL versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

Connector progress:

```sql
SELECT instance_id, shard_id, last_success_utc,
       stats_json - 'seed' AS progress_without_seed
FROM ops.connector_state WHERE instance_id=12345
ORDER BY shard_id;
```

### O05-61 — Failed ingestion retries even with an unchanged hash

Source: PR 396 / 26349461; PR 361 / 5ff985e2. Mode: hybrid.

Prerequisites: Isolated file-system host with controllable graph/embedding fault and QA-OCT05-FS-FAIL.txt / QA-OCT05-FS-GOOD.txt. Enable failure after FAIL raw-version mint; host logs are available. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: After FAIL mint induce an ingestion failure. Observe several retries and timestamp gaps. Restore the dependency without editing the file.

   Expected: FAIL is not hash-skipped: a retry remains pending and delays grow to a 600 s ingestion-failure cap; ingestion completes after recovery.

2. Action: Repeat the fault, gracefully stop AgentHost between retries and restart without editing FAIL. Wait for success and check GOOD plus both answers.

   Expected: FailedIngestFiles/retry state reloads from the cursor; FAIL indexes and GOOD is not permanently blocked. Restart does not turn failure into a successful unchanged skip.

Prompt 1, separate message:

```text
Return the control phrases from QA-OCT05-FS-FAIL.txt and QA-OCT05-FS-GOOD.txt.
```

PostgreSQL versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-62 — Graceful shutdown lets a minted file finish ingestion

Source: PR 396 / 26349461. Mode: hybrid.

Prerequisites: Isolated host and large QA-OCT05-FS-SHUTDOWN.txt. Fixture can delay ingestion after mint and release it before graceful shutdown timeout; do not kill the process. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: Begin ingestion and wait for SQL/trace mint evidence. Request graceful host stop, then release the ingestion delay.

   Expected: Shutdown does not immediately cancel already minted ingestion: it finishes and ingested_utc is set before host exit.

2. Action: Restart the host, wait for sync and ask for the control phrase.

   Expected: The file is searchable with no missing indexed content behind a saved hash. This case gives no guarantee for force kill or exceeded shutdown timeout.

Prompt 1, separate message:

```text
What exact control phrase is in QA-OCT05-FS-SHUTDOWN.txt?
```

PostgreSQL versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-66 — Expired calendar token and backfill change trigger a full pass

Source: PR 375 / 7d153c42. Mode: hybrid.

Prerequisites: Isolated Calendar provider fixture can return 410 to incremental events. Initial import/settings are saved; fixture/trace is required to prove 410. Do not manually alter opaque cursors. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: After initial sync return 410 on the next incremental request. Wait for fallback and two further polls.

   Expected: One full-window fallback obtains a new token; subsequent polls return to incremental mode and events are not lost.

2. Action: Change connector backfill settings to include prepared older QA-OCT05-CAL-OLD and wait for sync.

   Expected: Changing the window triggers full reimport and OLD indexes. Restore original settings after verification.

Prompt 1, separate message:

```text
Find QA-OCT05-CAL-OLD and return its exact control phrase.
```

PostgreSQL event versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-67 — Calendar restart preserves successful-prefix checkpoints

Source: PR 375 / 7d153c42. Mode: hybrid.

Prerequisites: Isolated Calendar import with several batch checkpoints and a provider fixture failing one event after a successful prefix. A previously saved event can be edited before retry. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: Import a prefix, fail the following event, edit one saved event and gracefully restart the host. Run again.

   Expected: The successful prefix is not reimported indefinitely; the edit is not skipped solely by event ID and its new version lands. The failed event imports after recovery.

Prompt 1, separate message:

```text
Return the latest control phrases from all events whose title starts with QA-OCT05-CAL.
```

PostgreSQL event versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-71 — A poison Drive file does not block others and outages do not charge retries

Source: PR 371 / dd8926b8. Mode: hybrid.

Prerequisites: Isolated Drive provider/ingestion fault fixture; A intentionally fails, B/C have indexable text and change between polls. All text-ingestion dependencies can be failed/recovered separately. File-ID logs are available. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: Fail A during initial import while B/C succeed. Run five counted polls with successful B/C text ingestion in each.

   Expected: B/C import and the crawl is not stuck on A. A retries independently and is abandoned after five counted failures until edit; one warning per file/pass. Photos/video without indexed text do not count as charging success.

2. Action: On a fresh fixture fail graph/embedding so no text file ingests. Observe more than five polls, restore the dependency without editing files.

   Expected: A global outage does not charge each file or advance the change cursor beyond failed text. Files import after recovery; Postgres outage ends the run rather than charging every following file.

PostgreSQL Drive versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

Progress:

```sql
SELECT instance_id, shard_id, last_success_utc,
       stats_json - 'seed' AS progress_without_seed
FROM ops.connector_state WHERE instance_id=12345
ORDER BY shard_id;
```

### O05-74 — REST pages retry with backoff while terminal errors fail immediately

Source: PR 373 / c5e65bfc. Mode: hybrid.

Prerequisites: Isolated WorldCentral/REST provider fixture: page 1 OK, page 2 one 503/429 with Retry-After then OK, page 3 OK. Separate 401/404 and exhausted-retry arms; AgentHost Information logs are available. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Action: Run the transient-page-2 arm and inspect provider request order, timestamps, log summary and page-3 ingestion.

   Expected: Retry stays on page 2 with Retry-After capped at 30 s and up to three retries. Success proceeds to page 3 without restarting page 1. Information has one Completed RunAsync summary per shard, not a line per item/page.

2. Action: Separately run terminal and exhausted-retry arms and wait for the next poll.

   Expected: 401/404 are not retried as transient. Exhausted retries end the pass; the next poll starts at page 1 rather than retaining an unsafe page offset.

PostgreSQL versions:

```sql
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-75 — Neo4j outage releases a work item without charging attempts

Source: PR 356 / d179d761. Mode: hybrid.

Prerequisites: Isolated test stack only; LocalApi migrations applied before AgentHost start. Prepare a signed entity_resolution item through normal ingestion and save its work_item_id; replace SQL UUID. Only test Neo4j can be stopped for 60 s.

1. Action: Record pending-item attempts, stop Neo4j for 60 s during processing and read SQL between releases, treating claimed snapshots separately.

   Expected: After each transient release the item is pending and attempts return to baseline; a claimed snapshot may temporarily show +1. No DLQ entry. Worker delay starts at 10 s and doubles to 5 min; first warning has a trace and repetitions are single lines.

2. Action: Restore Neo4j and wait for item success. Repeat using prepared provider 429/503 fixtures with Neo4j online.

   Expected: The item completes without lost work. Provider throttling/server outage also refunds attempts; permanent provider 400 belongs to a separate negative test and does not refund indefinitely.

PostgreSQL target work item:

```sql
SELECT work_item_id, kind, status, attempts, max_attempts, available_at,
       claimed_at, completed_at, transient_since, last_error
FROM ops.agent_work_item
WHERE work_item_id='00000000-0000-0000-0000-000000000005'::uuid;
SELECT work_item_id, kind, status, attempts, max_attempts, completed_at, last_error
FROM ops.agent_work_item_dlq
WHERE work_item_id='00000000-0000-0000-0000-000000000005'::uuid;
```

### O05-79 — Periodic workers log one trace per outage error

Source: PR 359 / e30e8419; PR 356 / d179d761. Mode: hybrid.

Prerequisites: Isolated updated stack with Information logs for scheduler, lease/reapers, heartbeat, retention and a configured test audit webhook. Postgres can be stopped for more than two cycles; use separate Neo4j outage for graph loops.

1. Action: Stop test Postgres for several cycles and collect timestamps/exception types per loop. Restore it, wait for success and repeat the outage.

   Expected: Each loop logs one trace per distinct failure signature; repeated failures are single lines with count/cause and recovery logs once. A new outage writes its first trace again. EF query/update/infrastructure traces do not duplicate it at Information.

2. Action: Repeat with Neo4j for synthesis enqueue/relationship reconcile. Inspect the three changed prefixes and a normal healthy cycle.

   Expected: Prefixes are Audit webhook push failed, Entity synthesis enqueue cycle failed, Connector relationship reconcile cycle failed. A healthy cycle without prior failure does not emit false recovery.

### O05-80 — HTTP reads survive a short Postgres restart

Source: PR 370 / ecdec820. Mode: api.

Prerequisites: Isolated stack only, Postgres retry defaults 7/10/60 in LocalApi/AgentHost. ChatRead with own sessions, controlled short-restart fixture, timestamps and baseline data. Client deadline exceeds 180 s.

1. Action: During GET /chat/sessions?limit=2 trigger a short 5–10 s Postgres restart. Wait for response and inspect retry warnings/JSON shape.

   Expected: The request finishes with 200 and correct own sessions after a pause; retry warnings show attempt/delay/cause. About 41 s is the delay budget, not total timeout including connection attempts.

2. Action: Separately repeat on MaxRetryCount=0 and on a profile with outage exceeding the full retry budget.

   Expected: Zero-retry mode has no automatic retry; a long outage ends in an error rather than an infinite hang. A new GET succeeds after recovery.

### O05-81 — Finished-answer save and regenerate retry as a whole

Source: PR 370 / ecdec820. Mode: api.

Prerequisites: Isolated test session; fixture can break the Postgres connection specifically during finished-answer save and regenerate preparation. Sanitized controller/DB trace is required; a random restart does not prove this branch.

1. Action: Create an own session, POST /chat/stream with the prompt, inject a short DB failure at completed-answer persistence and wait for SSE end.

   Expected: Save retries as a whole; after recovery history has one completed answer and one user message for the turn without loss/duplicates. HTTP 200 without successful SSE completion is not Pass.

2. Action: POST /chat/stream with retryLatest=true in the same session, fail briefly during regenerate preparation, then GET messages.

   Expected: Regenerate completes without duplicating the user turn; history follows normal regeneration semantics. No nested-transaction error or partial cleanup remains.

Prompt 1, separate message:

```text
Reply with exactly: QA-OCT05 database retry check.
```

PostgreSQL own session messages:

```sql
SELECT id, session_id, role, status, created_utc
FROM chat.message WHERE session_id=123456789 ORDER BY created_utc,id;
```

### O05-82 — RLS does not leak users across pooled connections

Source: PR 368 / 2c98ec31. Mode: api.

Prerequisites: Corporate direct Postgres or confirmed session pooler, A/B with different own chats and ChatRead. Small pool forces reuse; both auth fixtures/baseURL are configured. A separate SQL-client SELECT cannot prove API connection state. Before this command require LAUNCHAI_TEST_POSTGRES for a disposable migrated database. Missing env is Blocked; some Fact tests silently return and appear passed without running assertions.

1. Action: Alternate and concurrently run GET /chat/sessions and GET /chat/sessions/{ownId}/messages as A/B; compare IDs/owners with fixture baselines.

   Expected: Each user sees only their own sessions/messages; physical connection reuse does not carry app.current_user_id across users. Cross-owner GET does not expose content.

2. Action: For user switches on one open connection, rollback and no-user, run RlsSessionInterceptorIntegrationTests on scratch DB.

   Expected: Live tests run without skips and prove reapply after rollback/pooled checkout plus fail-closed no-user. HTTP-only results do not prove the internal rollback branches.

PowerShell companion RLS gate:

```powershell
if ([string]::IsNullOrWhiteSpace($env:LAUNCHAI_TEST_POSTGRES)) { throw 'Blocked: disposable migrated PostgreSQL fixture is required' }
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~RlsSessionInterceptorIntegrationTests' --logger 'console;verbosity=normal'
```

### O05-84 — Honorific and apartment searches find the correct passenger

Source: PR 329 / f3fb97e5. Mode: manual.

Prerequisites: WorldCentral action catalog in a test account: Paul Coralton (R, apartment 705, onboard today), Paul Coralton (G, apartment 706, offboard), Oliver Coralton (S, apartment 707, onboard today), service QA-OCT05-Service. Adjust onboard dates to the execution day and record passenger UUIDs from WorldCentral UI. /logbook-create and /logbook-update are enabled. Do not submit drafts. search_passengers reads live WorldCentral, not the Neo4j roster.

1. Action: In a new chat send the /logbook-create prompt for Mr. Paul Coralton apt #705. Check draft passenger UUID/apartmentNumber and use the service fixture for required clarifications.

   Expected: Mr., apt and # do not become required name matches. All meaningful words match, R/705 is selected and the apartment fills without another question for this unambiguous fixture.

2. Action: In separate chats repeat with paul coralton APARTMENT 0705 and surname plus apartment. Verify the same UUID and do not press Confirm.

   Expected: Case/leading-zero normalization preserves the selected passenger. Guest 706 is not substituted for resident 705 and no records are submitted.

Prompt 1, separate message:

```text
/logbook-create Draft a QA-OCT05-Service entry for Mr. Paul Coralton apt #705 on 2026-10-05 at 15:00. Description: QA-OCT05 passenger lookup check. Do not submit.
```

Prompt 2, separate message:

```text
/logbook-create Draft a QA-OCT05-Service entry for paul coralton APARTMENT 0705 on 2026-10-05 at 15:00. Description: QA-OCT05 passenger lookup check. Do not submit.
```

Prompt 3, separate message:

```text
/logbook-create Draft a QA-OCT05-Service entry for Coralton apartment 705 on 2026-10-05 at 15:00. Description: QA-OCT05 passenger lookup check. Do not submit.
```

### O05-85 — Resident/guest types are respected and substitutions require confirmation

Source: PR 329 / f3fb97e5. Mode: manual.

Prerequisites: WorldCentral action catalog in a test account: Paul Coralton (R, apartment 705, onboard today), Paul Coralton (G, apartment 706, offboard), Oliver Coralton (S, apartment 707, onboard today), service QA-OCT05-Service. Adjust onboard dates to the execution day and record passenger UUIDs from WorldCentral UI. /logbook-create and /logbook-update are enabled. Do not submit drafts. search_passengers reads live WorldCentral, not the Neo4j roster.

1. Action: In separate chats request drafts for resident Paul Coralton, guest Paul Coralton and social resident Oliver Coralton. Compare UUID/type with fixtures.

   Expected: Resident means R/S and guest means G. Apartment ownership does not define type; guest 706 remains a guest. Correct UUIDs are selected or ambiguity is explicitly clarified.

2. Action: In a fourth chat name resident Paul Coralton apartment 706, a contradictory fixture. Do not confirm any proposed substitution.

   Expected: The assistant explains the mismatch and asks before switching to a similar guest/other passenger; a draft with the wrong UUID is not treated as ready to submit.

Prompt 1, separate message:

```text
/logbook-create Draft only: QA-OCT05-Service for resident Paul Coralton on 2026-10-05 at 15:00; description QA-OCT05 resident check. Do not submit.
```

Prompt 2, separate message:

```text
/logbook-create Draft only: QA-OCT05-Service for guest Paul Coralton on 2026-10-05 at 15:00; description QA-OCT05 guest check. Do not submit.
```

Prompt 3, separate message:

```text
/logbook-create Draft only: QA-OCT05-Service for social resident Oliver Coralton on 2026-10-05 at 15:00; description QA-OCT05 social resident check. Do not submit.
```

Prompt 4, separate message:

```text
/logbook-create Draft only for resident Paul Coralton apartment 706. Do not switch to a guest or another passenger without asking me.
```

### O05-86 — Common names use a deeper candidate set and explicit narrowing

Source: PR 329 / f3fb97e5. Mode: manual.

Prerequisites: WorldCentral action catalog in a test account: Paul Coralton (R, apartment 705, onboard today), Paul Coralton (G, apartment 706, offboard), Oliver Coralton (S, apartment 707, onboard today), service QA-OCT05-Service. Adjust onboard dates to the execution day and record passenger UUIDs from WorldCentral UI. /logbook-create and /logbook-update are enabled. Do not submit drafts. search_passengers reads live WorldCentral, not the Neo4j roster. Also prepare >40 Paul matches, including onboard R/705 beyond the old source limit of 20. Rare surname/apartment returns a complete page (<100). WorldCentral fixture/trace controls source ordering.

1. Action: Send the broad Paul prompt and inspect sanitized search_passengers results: candidates, totalReturned/pageSize/truncated and ordering.

   Expected: Source fetch requests up to 100 and the model receives at most 40; onboard-today ranks first, then R/S residents. Overflow is marked truncated and not presented as final not found.

2. Action: Answer the narrowing request with the second prompt in the same chat: Coralton apartment705. Inspect the draft UUID.

   Expected: R/705 is found; all-word filtering works over the candidate union/complete rare page, not merely the first 20. An exact totalMatched is omitted when a full/overflow source page makes the total unknown.

Prompt 1, separate message:

```text
/logbook-create Draft only: QA-OCT05-Service for Paul on 2026-10-05 at 15:00. Help me identify the correct passenger; do not conclude not found from a truncated list.
```

Prompt 2, separate message:

```text
I mean resident Paul Coralton, apartment 705. Keep this as a draft only.
```

### O05-87 — WorldCentral lookup failure is distinct from no match

Source: PR 329 / f3fb97e5. Mode: hybrid.

Prerequisites: WorldCentral action catalog in a test account: Paul Coralton (R, apartment 705, onboard today), Paul Coralton (G, apartment 706, offboard), Oliver Coralton (S, apartment 707, onboard today), service QA-OCT05-Service. Adjust onboard dates to the execution day and record passenger UUIDs from WorldCentral UI. /logbook-create and /logbook-update are enabled. Do not submit drafts. search_passengers reads live WorldCentral, not the Neo4j roster. Isolated WorldCentral endpoint/network fixture can fail all searches; use uncached unique queries or a fresh server process. Control only the test endpoint.

1. Action: Enable lookup failure and send the first prompt. Observe retry once and sanitized tool payload.

   Expected: lookupFailed=true and totalMatched is not reported as zero. After another failure the user is told search is unavailable rather than the passenger missing; no passenger UUID is invented.

2. Action: Restore the endpoint and in a fresh chat search known no-match QAOctFiveNoSuchPassenger505. Compare results.

   Expected: A successful empty lookup is not lookupFailed. The assistant asks for surname/apartment before final not found; a failed lookup does not poison a later healthy attempt.

Prompt 1, separate message:

```text
/logbook-create Draft only for QAOctFiveUnavailablePassenger505. Tell me if passenger search is unavailable; do not invent a passenger.
```

Prompt 2, separate message:

```text
/logbook-create Draft only for QAOctFiveNoSuchPassenger505. Ask me to clarify if there is no reliable match.
```

### O05-88 — Passenger search also works in logbook update

Source: PR 329 / f3fb97e5. Mode: manual.

Prerequisites: WorldCentral action catalog in a test account: Paul Coralton (R, apartment 705, onboard today), Paul Coralton (G, apartment 706, offboard), Oliver Coralton (S, apartment 707, onboard today), service QA-OCT05-Service. Adjust onboard dates to the execution day and record passenger UUIDs from WorldCentral UI. /logbook-create and /logbook-update are enabled. Do not submit drafts. search_passengers reads live WorldCentral, not the Neo4j roster. Existing test logbook QA-OCT05-UPDATE is tied to R/705 with a known date. Inspect the update draft without execution.

1. Action: Send the /logbook-update prompt. If asked, select only QA-OCT05-UPDATE and inspect passenger UUID.

   Expected: Update finds the same R/705 with title/apartment normalization rather than guest706. The draft changes only the test entry description and is not submitted.

Prompt 1, separate message:

```text
/logbook-update Find the QA-OCT05-UPDATE entry for Mr. Paul Coralton apt #705 on 2026-10-05. Draft a description change to QA-OCT05 updated passenger check. Do not submit.
```

### O05-96 — New categorizer configuration and working routing

Source: 6c0b8dfe. Mode: manual.

Prerequisites: Shipped LocalApi categorizer config without client override: Provider=openai, Model=gpt-5.6-luna, ThinkingLevel=off. A working key is in the normal secret store; QA-OCT05-drop.txt and WorldCentral apartments exist. Answer log/sanitized provider trace is available.

1. Action: Send each of the three prompts in a fresh chat; inspect answer-log component config and categorizer result/trace.

   Expected: When categorization actually runs, provider/model match config, reasoning is off and the selected route completes without schema/provider errors. Normal categorizer-bypass routes do not prove this case.

2. Action: Compare answers with TXT/apartments fixtures. If overrides are active, record actual config and mark the shipped-default arm Blocked until an isolated profile is available.

   Expected: TXT gives coral triangle 505, apartments belong to the correct collection and the general answer completes. PR latency measurements are not a mandatory environment threshold.

Prompt 1, separate message:

```text
What exact control phrase is in QA-OCT05-drop.txt?
```

Prompt 2, separate message:

```text
Show three apartments from World Central and state each apartment number.
```

Prompt 3, separate message:

```text
Explain in one sentence what a library is.
```

### O05-98 — Anthropic stream errors preserve the upfront status meaning

Source: PR 356 / d179d761. Mode: hybrid.

Prerequisites: Isolated Anthropic provider fixture returns HTTP200 with an SSE error after some text; separate overloaded_error/api_error/rate_limit_error arms. DesktopApp uses the test model. Do not intentionally throttle a real provider.

1. Action: For each arm send the prompt through POST /chat/stream and capture sanitized events. Also run the overloaded arm in DesktopApp.

   Expected: A midstream error is a failed turn even with HTTP200. overloaded_error maps to 529, api_error to 500 and rate_limit_error to 429; UI explains Anthropic 529 — Overloaded like an upfront refusal rather than only an untyped stream error.

2. Action: Compare with upfront errors for each status, then restore a healthy fixture and send a new request.

   Expected: Status classification matches streamed/upfront errors and a later healthy turn completes. Partial text is not labeled a complete successful answer. API-only evidence does not prove exact UI wording.

Prompt 1, separate message:

```text
Reply with exactly: QA-OCT05 Anthropic stream check.
```

### O05-100 — Update a draft from an older unloaded message page

Source: PR 369 / 52090684. Mode: manual.

Prerequisites: Own conversation has >50 messages with a pending Logbook draft on an older message outside the first page. Action schema and service/passenger fixtures exist; active profile has required unified follow-up. Check main chat and Sidecar separately.

1. Action: Open the newest50 conversation without loading older messages. Ask to update the existing draft description and wait for the draft update event.

   Expected: The client fetches the missing draft card from the server via GET draft/schema and displays the update instead of dropping the event. Draft ID is retained without an unrelated duplicate.

2. Action: Load older messages and inspect the original card/new description. Repeat in Sidecar without confirming.

   Expected: Description matches QA-OCT05 unloaded draft updated; old-message sources/position are retained. Failed fetch/gone draft logs a diagnostic without crashing; that negative arm needs a separate fixture.

Prompt 1, separate message:

```text
Update the description of my existing pending QA-OCT05 Logbook draft to exactly QA-OCT05 unloaded draft updated. Keep the same draft and do not submit.
```

## Component and controlled-environment companion cases

These cases have no sufficient API-only oracle. Retain the same ID in the test report and run the listed .NET gate or controlled UI/environment procedure. Do not fabricate a LocalApi endpoint to turn them into an HTTP test. Missing means Blocked.

### O05-18 — Document listing keeps chunkless records and sorts them consistently

Prerequisites: A current local development Neo4j or a separate writable test instance allows temporary nodes. NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD point to it in the current PowerShell session. Its default database is neo4j. The tests create temporary DataItem/Chunk nodes with a unique prefix and remove them after verification.

1. From the repository root, run the PowerShell commands in Test data. Confirm NEO4J_URI points to the intended local Neo4j instance.

   Expected: All four ListDataItemsLiveTests run: 4 passed, 0 failed, 0 skipped. Skipped tests do not count as verification.

2. Review the results of List_CutsToNewestN_KeepsChunklessRecords_AndSnippetsFromLowestOffsetChunk and List_BreaksTimestampTies_ByExternalIdThenDataItemKey_IncludingAtTheCut.

   Expected: The first test proves that a DataItem without a Chunk survives the newest-N limit and has an empty snippet when summary is absent. The second proves descending createdAtUtc order, then ascending externalId and dataItemKey, with the same limited set on a repeated call.

PowerShell:

```
$neo4jPassword = Read-Host 'Neo4j password' -AsSecureString
$env:NEO4J_PASSWORD = [System.Net.NetworkCredential]::new('', $neo4jPassword).Password
$env:LAUNCH_NEO4J_LIVE = '1'
dotnet test .\tests\Integration\Launch.Ai.Tests.Integration.csproj --filter 'FullyQualifiedName~ListDataItemsLiveTests' --logger 'console;verbosity=normal'
```

### O05-73 — Large imports clear EF tracking and survive a failed item

Prerequisites: Isolated file-system import of >20K small readable files; a separate provider fixture can fail one item save between healthy items. Debug/trace and AgentHost memory are observable. Replace 12345 in SQL with the isolated connector ID and confirm the query returns the prepared records.

1. Start import and record memory plus Processed file change gaps at beginning/middle/end. After warmup compare equal windows and file sizes.

   Expected: Tracked entries do not systematically accumulate per processed item; trace confirms reset after processed and unchanged items. Overall memory need not be perfectly flat because parser/model caches also use memory.

2. On the isolated failure fixture fail one item save, recover and inspect the next good item plus any unsaved-tracked-changes warning.

   Expected: The good item saves using a clean tracking state. Unsaved changes detected by cleanup produce a dropped-entry warning; the failed entity does not poison subsequent saves.

PostgreSQL versions:

```
SELECT i.id AS raw_item_id, i.source, i.external_id, v.id AS raw_version_id,
       v.version_n, v.bytes_size, v.minted_utc, v.ingested_utc, v.change_reason
FROM raw.raw_item i JOIN raw.raw_version v ON v.raw_item_id=i.id
WHERE i.instance_id=12345
ORDER BY i.external_id, v.version_n;
```

### O05-76 — Permanent errors and the refund ceiling reach the DLQ

Prerequisites: Isolated queue fixture creates valid signed items; controlled provider 400 and a separate transient_since >1 h item. Do not insert arbitrary unsigned payloads into a working queue. Use the live test command instead of waiting an hour. Before this command require LAUNCHAI_TEST_POSTGRES for a disposable migrated database. Missing env is Blocked; some Fact tests silently return and appear passed without running assertions.

1. Run PostgresWorkItemClaimerIntegrationTests on prepared disposable local PostgreSQL and inspect release/refund/ceiling/wrong-owner/expired-lease results.

   Expected: All discovered live tests execute without skips: refund does not depend on enqueue age, charged failures after the ceiling reach dead, wrong workers do not change state and old workers cannot complete reclaimed items.

2. With provider-400 fixture inspect attempts before/after each failure and DLQ after max_attempts; save ID-scoped SQL.

   Expected: Permanent failure charges attempts and reaches dead/DLQ at the limit; it is not mislabeled transient. Do not log secrets or payload.

PostgreSQL target work item:

```
SELECT work_item_id, kind, status, attempts, max_attempts, available_at,
       claimed_at, completed_at, transient_since, last_error
FROM ops.agent_work_item
WHERE work_item_id='00000000-0000-0000-0000-000000000005'::uuid;
SELECT work_item_id, kind, status, attempts, max_attempts, completed_at, last_error
FROM ops.agent_work_item_dlq
WHERE work_item_id='00000000-0000-0000-0000-000000000005'::uuid;
```

PowerShell live queue tests:

```
if ([string]::IsNullOrWhiteSpace($env:LAUNCHAI_TEST_POSTGRES)) { throw 'Blocked: disposable migrated PostgreSQL fixture is required' }
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~PostgresWorkItemClaimerIntegrationTests' --logger 'console;verbosity=normal'
```

### O05-77 — Claim index and DLQ retention on a disposable database

Prerequisites: Disposable local PostgreSQL for existing live tests; verify their endpoint/config in source and create/drop scratch-DB privileges. Never purge a production DLQ. EXPLAIN needs a large pending fixture; a small queue may legitimately use a seq scan. Before this command require LAUNCHAI_TEST_POSTGRES for a disposable migrated database. Missing env is Blocked; some Fact tests silently return and appear passed without running assertions.

1. After LocalApi migration execute the index query. On a large fixture run read-only EXPLAIN and companion claim-index tests.

   Expected: ix_agent_work_item_claim is (kind, priority, available_at), partial on status=pending. With a suitable backlog the plan uses the index without Sort; the test proves actual ClaimSql, which a simplified SELECT alone cannot.

2. Run retention live tests on scratch DB for old/fresh dead items, completed items, 0/negative/huge retention and 0/negative IntervalMinutes.

   Expected: Default 30-day DLQ retention removes only eligible old dead items; zero disables purge and 0/negative work-item retention disables that purge. Interval clamps to at least one minute without a busy loop/crash. Fixture cleans its data.

PostgreSQL index and read-only candidate plan:

```
SELECT indexdef FROM pg_indexes
WHERE schemaname='ops' AND tablename='agent_work_item' AND indexname='ix_agent_work_item_claim';
EXPLAIN (COSTS, VERBOSE)
SELECT work_item_id FROM ops.agent_work_item
WHERE kind='entity_resolution' AND status='pending' AND available_at<=NOW()
ORDER BY priority,available_at LIMIT 1 FOR UPDATE SKIP LOCKED;
```

PowerShell integration gates:

```
if ([string]::IsNullOrWhiteSpace($env:LAUNCHAI_TEST_POSTGRES)) { throw 'Blocked: disposable migrated PostgreSQL fixture is required' }
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~PostgresWorkItemClaimIndexTests|FullyQualifiedName~RetentionEnforcementWorkerDlqLivePostgresTests' --logger 'console;verbosity=normal'
```

### O05-83 — Corporate startup rejects unsafe pool settings

Prerequisites: Separate Corporate LocalApi profile with original connection string saved without printing it. Change one flag/port at a time in a copy through deployment tooling. Separate Local-mode arm; do not point the test at a real transaction pooler.

1. Start Corporate arms with Multiplexing=true, No Reset On Close=true and port=6432 without Postgres:PoolerSessionModeConfirmed=true.

   Expected: Each arm is rejected at startup with a clear reason before serving requests. Full connection strings/passwords are not included in the report.

2. Restore safe direct-5432/session-pooler settings and start. Test confirmation=true only against a genuinely session-mode fixture.

   Expected: Correct Corporate config starts. True is a deployment confirmation, not proof of session mode; Local does not inherit the Corporate startup restriction.

### O05-89 — Question embeddings are cached with single-flight

Prerequisites: Existing offline unit fixtures; HTTP chat latency does not prove embed call count. These unit tests need no user credentials.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: CachingEmbedder/EmbedderFactory tests execute: repeated identical text does not re-embed, identical concurrent calls share work, failures are not cached as success, query/document keys differ and the active-provider wrapper is reused.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~CachingEmbedderTests|FullyQualifiedName~EmbedderFactoryTests' --logger 'console;verbosity=normal'
```

### O05-90 — Entity registry and document-type caches refresh correctly

Prerequisites: Existing offline tests and private-registry live fixtures only on a disposable DB. UI questions are not a SQL-count oracle; restart AgentHost after vocabulary upgrades.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Caches perform initial read, reuse and controlled refresh; a new shared type is reused instead of a private duplicate. DataItem types become visible after stale refresh; a first-turn new type missing during the refresh window is not a regression.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~EntityTypeRegistryCacheTests|FullyQualifiedName~PrivateEntityTypeRegistryLiveTests|FullyQualifiedName~DataItemTypesCacheTests' --logger 'console;verbosity=normal'
```

### O05-91 — Alias-index lookup and windowed embedding backfill remain complete

Prerequisites: Disposable Neo4j; inspect live-test gates, enable LAUNCH_NEO4J_LIVE only for that fixture and use hidden existing environment credential setup. Missing gates/rows are Blocked.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Live tests execute: indexed alias candidates retain the previous contract; backfill windows handle gaps/ineligible records without skipping eligible chunks, with correct embedding/sentence-node counts and content.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~AliasCandidateLookupLiveTests|FullyQualifiedName~EmbeddingBackfillRunnerLiveTests' --logger 'console;verbosity=normal'
```

### O05-92 — Raw-upsert atomicity and SQL latest-version selection

Prerequisites: Disposable local PostgreSQL; existing tests create scratch databases using their source-defined local endpoint. Verify address/privileges before executing; never repoint to shared production DB.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: All selected live tests run without skips: item+version1 use one round trip and attachments one more, version failure rolls back the item, concurrent versions are distinct, latest pairs select the proper max version per instance/source account and attachment ref_count equals joins.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~PostgresRawContentStoreUpsertLiveTests|FullyQualifiedName~PostgresRawContentStoreLatestPairLiveTests' --logger 'console;verbosity=normal'
```

### O05-93 — SQL retention and detection-reach aggregation preserve semantics

Prerequisites: Disposable PostgreSQL with seeded detection conversations/replay sources; inspect existing fixtures. Never test deletion on a production database; shared connector/group-access fixture is separate. Before this command require LAUNCHAI_TEST_POSTGRES for a disposable migrated database. Missing env is Blocked; some Fact tests silently return and appear passed without running assertions.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Detection counts distinct conversation scopes with correct reach; retention applies SQL cutoffs. Cached connector access returns the correct groups/allow-lists and never invents access for missing fixtures.

PowerShell:

```
if ([string]::IsNullOrWhiteSpace($env:LAUNCHAI_TEST_POSTGRES)) { throw 'Blocked: disposable migrated PostgreSQL fixture is required' }
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~DetectionReachServiceIntegrationTests|FullyQualifiedName~CachedConnectorAccessServiceTests|FullyQualifiedName~RetentionEnforcementWorkerDlqLivePostgresTests' --logger 'console;verbosity=normal'
```

### O05-94 — Pooled HTTP clients for webhooks and image recognition

Prerequisites: Existing unit HTTP-handler fixtures; do not send real webhook messages. Live transport additionally requires a test receiver and fake image provider. Handmade HTTP does not exercise AgentHost pusher/ImageParser.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Tests prove factory-created clients across repeated calls, correct success/error/cancellation handling and preserved payload semantics. A manual POST to a localhost receiver does not prove the pooled production client.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~AuditWebhookPusherTests|FullyQualifiedName~ImageParserHttpClientTests' --logger 'console;verbosity=normal'
```

### O05-95 — Retry classifier distinguishes command and connection timeouts

Prerequisites: Offline strategy fixtures and disposable local PostgreSQL for live tests; inspect source targets. Do not run pg_sleep/backend kills on a shared database.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Command timeouts/pool exhaustion do not retry; connection timeouts/network transients do. Caller-managed transactions do not become unsupported-strategy errors. Whole-unit save/regenerate retry is proven by live fixtures; skips are not evidence.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~LaunchAiRetryingExecutionStrategyTests|FullyQualifiedName~PostgresResilienceLivePostgresTests' --logger 'console;verbosity=normal'
```

### O05-97 — JIT claims caching reacts to role/group changes

Prerequisites: Existing middleware unit fixtures with a controlled clock/claims/user state. Corporate HTTP deactivation is covered by O05-22; never hand-edit claims in a real JWT.

1. Inspect test source, fixture gates and target database, then execute the supplied command. Save passed/failed/skipped results.

   Expected: Same claims skip sync but still read current user; changed/revoked roles/groups resync next request, order-only changes hit cache; TTL expires, zero disables caching, users remain isolated and failed sync is not cached.

PowerShell:

```
dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~JitProvisioningMiddlewareTests' --logger 'console;verbosity=normal'
```

### O05-99 — Context observation resumes after traversal timeouts

Prerequisites: Windows, updated DesktopApp and ContextProviderKit. Dock Sidecar to the target window. Before each prompt wait for the context update (usually about one second), then wait for the full answer. Redaction requires raw helper context JSON evidence, not only LLM output. Isolated app/browser fixture can slow or stall UIA traversal without killing the window, then recover. Helper logs must confirm the timeout. Missing fixture is Blocked; slow LLM responses are not UIA timeouts.

1. Dock Sidecar and obtain healthy snapshot A. Delay the next UIA traversal until timeout, change content to QA-OCT05-B during the pause and recover the app.

   Expected: Timeout does not permanently terminate observation and the pending trigger is retained. Recovery produces current B without redocking or waiting for a minute.

2. Repeat with initial traversal exceeding three seconds in a fresh helper process, followed by a healthy change and the prompt.

   Expected: A slow initial read does not block the entire session; adaptive retry resumes context updates and the answer uses current B.

## Cleanup and verification report

Restore faults first, then original settings and fixture activation. Clean up only explicitly owned sessions/drafts/files through existing authorized helpers; deleting production queues or shared data is outside scope. Log no Authorization, tokens, cookies, connection strings, API keys, ciphertext, real mailbox bodies or unrelated records. Keep synthetic control phrases only where assertions need them.

Run selected tests from the IDE and a full isolated API suite. Report each case as Passed, Failed or Blocked with the prerequisite reason; preserve API/companion/UI coverage separately. Attach actual runtime traces/results rather than calling source inspection, discovery or document validation a product pass.

PR387 test-only companion command: `dotnet test .\tests\Unit\Launch.Ai.Tests.Unit.csproj --filter 'FullyQualifiedName~AnalyticsConversationEndpointsTests' --logger 'console;verbosity=normal'`. Read its environment gates before interpreting results.

Primary source contracts: ChatController.cs, ChatSessionsController.cs, ActionDraftController.cs, RerankerBenchController.cs and Program.cs under src/Api/LocalApi; SearchToolExecutor.Count.cs, FollowUpOrchestrator.cs, ResponsesToolSchema.cs, SearchPassengersTool.cs/PassengerCatalog.cs, RlsSessionInterceptor.cs, PostgresResilienceOptions.cs/LaunchAiRetryingExecutionStrategy.cs and workqueue/connector source files listed in source-audit-2026-10-05.json.
