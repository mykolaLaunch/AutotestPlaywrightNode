# Playwright API handoff — dev, 02 October 2026

Implement tests for **O02-04 through O02-23** from `manual-test-plan-2026-10-02.html` and `cases-2026-10-02.json`, preserving the case IDs, exact prompts, prerequisites, expected results, and database queries. The English Qase import is `qase-import-2026-10-02.csv`. Scope: BASE `82390b99c5b7d73f70acd23c2ea8e8662bef4112` exclusive, HEAD `72aa97f2c95aa3d7aeb60afc1ede85a872d21818` inclusive.

Create one `october-02-merged-changes.spec.ts` with independently runnable tests. Inspect the existing Playwright project and reuse its auth provider, request fixtures, database clients, SSE parser, and safe logging. Do not implement application changes as part of this task. There is no LocalApi `/list_items` or `/count_records` endpoint: these are internal agent tools reached through chat.

O02-01—03 are Desktop UI category checks and are excluded from API-only automation. **O02-04 is hybrid:** a test receiver can verify the submitted HTTP report, but the labels and origin are constructed by DesktopApp. Sending handmade multipart directly proves only receiver transport; it cannot pass the Desktop regression. If no Desktop driver or user-assisted capture is available, mark O02-04 Blocked for end-to-end coverage.

## Environment and fixtures

- Use configured `baseURL`. Committed LocalApi development listeners are HTTP localhost:5198 and HTTPS localhost:5199; actual Corporate/deployed URL comes from the environment. Never assume HTTP 5199.
- Use existing Bearer/SSO fixtures. Read `/auth/mode` and authenticated `/auth/me`; chat writes need `ChatWrite`, history and answer logs need `ChatRead`. Do not print authorization headers, keys, cookies or full unrelated records.
- Run against the stated HEAD. Record actual server build evidence separately from local Git SHA. Save/restore configuration in the test profile and restart LocalApi for configuration changes. Prefer distinct preconfigured baseURLs for flag-on / flag-off / undeclared-collection arms; do not race tests by changing one running server globally.
- Keep fixtures stable. Obtain effective Corporate instance/scope grants for each identity and use the exact access predicate below. Missing/unknown grants or missing field data must be `test.skip` / Blocked with a concrete reason. Never compare a limited-user answer against an unrestricted database count.
- Use only shared `:DataItem` fixtures for counts; this implementation does not scan the private in-memory overlay. Do not label a private-mail comparison a passing count test.
- Compare PostgreSQL bigint identifiers as strings or BigInt, not unsafe JavaScript numbers. Use a bigint-aware JSON parser/transport if the runtime can emit identifiers beyond Number.MAX_SAFE_INTEGER; never round-trip a rounded session/message ID.
- For O02-20—23 use the unified and unified-follow-up configuration. For O02-22/23 the **search tool provider** must be OpenAI with Responses (`tool_api=responses`); changing only the answer model is insufficient.
- Database queries in each case are read-only. Do not populate production collections to force special fallback/ambiguity fixtures. O02-09 and O02-19 are conditional infrastructure-dependent cases. No rows for a required fixture is Blocked, not a pass.

## Configuration fragments

Merge the following into a dedicated LocalApi profile; preserve all unrelated keys and credentials. Declare only collections which actually have parser-generated `Label: value` lines. Replace the model placeholder with the environment's existing working OpenAI model.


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

```json
{
  "Retrieval": {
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

O02-05 and O02-17 need `Retrieval:RecordCountsEnabled=false`; O02-15 needs the flag on with `events` absent from the declared collection list. Restore original values afterward. O02-05 includes a known flag-off answer wording weakness documented in the changelog: do not weaken the completeness assertion to make it pass.

## HTTP contracts

Create a test-owned session:

```http
POST /chat/sessions
Authorization: Bearer <from-existing-auth-fixture>
Content-Type: application/json

{"title":"QA-OCT02 O02-06"}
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
- OR applies to repeated values of one label; different labels use AND. Equality is chosen per criterion across the metadata population, with token containment used only when that criterion has no equality hit. This is not numeric range comparison. O02-09 explicitly requires no exact `Port: Seward` anywhere in the visible collection.
- Buckets use the first carrying field line in document chunk order (`HAS_CHUNK.i`); one record counts once. Raw field buckets are capped at 100 before aliases are merged; `(other values)` and `(no value)` have different meanings. Check all relevant tails against the complete database distribution.
- Date limits apply to `createdAtUtc`: inclusive from, exclusive to. Preserve deployment-specific zoneless-date handling. Do not substitute the event date found in body text.
- `countOnly=true` legitimately returns no chunks/citations. A COUNT answer can pass without citations. Do not assert citations must be nonempty for count-only cases.
- O02-20 must prove ordinary follow-up execution; O02-21 must prove redirect. A correct answer on another route proves only answer correctness, not that branch.

## O02-04 multipart receiver

Configure DesktopApp `Feedback:EndpointUrl` to an isolated receiver. Capture `POST` multipart part `report` (Content-Type application/json), optional `file0...`, `logs` and `answer_log`. Header `X-Feedback-Report-Id` correlates captures. Return an ordinary 2xx. The report uses camelCase fields: `category`, `description`, `origin`, optional `sessionId` / `messageId`. Assert selected strings exactly and origins `settings-general`, `chat-message`, `sidecar-message`. The LocalApi thumbs endpoint `/chat/messages/{id}/feedback` accepts verdict/revision and is unrelated to category labels. Do not send test reports to the production feedback service.

## Database setup and diagnostic queries


Corporate initial parameters (replace [] with confirmed effective grants):

```cypher
:params {"allowedInstanceIds": [], "allowedScopeIds": [], "userEntityId": null, "authorEmail": "qa-oct02-author@example.test", "authorEntityIds": []}
```

Local-only parameters:

```cypher
:params {"allowedInstanceIds": null, "allowedScopeIds": null, "userEntityId": null, "authorEmail": "qa-oct02-author@example.test", "authorEntityIds": []}
```

```sql
SELECT id, email, status FROM auth."user"
WHERE lower(email) = lower('qa-oct02-user@example.test');

SELECT id, connector_id, display_name, enabled, access_policy,
       access_rules_json, owner_user_id, is_private
FROM ops.connector_instance WHERE connector_id = 'world-central'
ORDER BY id;

SELECT id, instance_id, scope_name, parent_scope_id, access_policy, access_rules_json
FROM ops.data_scope
WHERE instance_id IN (SELECT id FROM ops.connector_instance WHERE connector_id = 'world-central')
ORDER BY instance_id, id;

SELECT group_id, user_entity_id FROM ops.user_group_member
WHERE user_entity_id IN (SELECT id FROM auth."user" WHERE lower(email)=lower('qa-oct02-user@example.test'));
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

## Case-by-case implementation instructions

The following is the same inventory as the manual HTML and Qase, translated to English. Category lists/data are exact strings; database query labels stay outside executable blocks. All Neo4j queries need the shared access parameters above.


### O02-04 — New category submission and Other origin separation

Source: PR 378.

Prerequisites: Isolated environment: DesktopApp Feedback:EndpointUrl points to a test multipart receiver whose request body can be inspected. Main chat and Sidecar each have a completed answer. Do not use the production feedback endpoint.

1. From Settings → Provide Feedback, submit reports for the two supplied new categories and Other, one at a time. Description: QA-OCT02 feedback category check. Inspect the receiver report JSON part.

   Expected: report.category exactly equals the selected label; origin is settings-general. A 2xx receiver response closes the dialog as a successful submission.

2. On the main-chat answer submit Safety or content concern and then Other. In Sidecar submit Other. Compare report parts.

   Expected: category is preserved without renaming. Other is distinguished by origin: chat-message / sidecar-message / settings-general. Message reports carry sessionId/messageId for the selected answer.

Settings categories to submit

```text
Something I like or works well
Suggestion or feature request
Other
```

Multipart report fields

```text
category: selected display label
description: QA-OCT02 feedback category check
origin: settings-general | chat-message | sidecar-message
```

### O02-05 — Counts disabled: ordinary listing and honest completeness

Source: PR 386.

Prerequisites: On a separate LocalApi profile omit RecordCountsEnabled and StructuredFieldCollections or set false and []; restart LocalApi. More than 25 apartments are visible. The database query uses the same access rights.

1. Run the database query. In a new chat send the five-example prompt, then the count prompt.

   Expected: Ordinary listing works without errors caused by new parameters; examples belong to apartments.

2. Compare the count answer with the database total; save the answer and available diagnostics.

   Expected: No new COUNT block or extended countOnly catalog appears. Without an exhaustive count the answer describes found records and incomplete coverage. A capped result of 25 must not be called the exact total. The changelog documents a known flag-off wording problem; reproducing it is Fail, not Blocked.

Neo4j total

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central Show five apartments from the apartments collection, without any date filter.
```

Prompt 2

```text
@include:world-central How many apartments are there in the apartments collection in total? Do not apply a date filter.
```

### O02-06 — Exact total beyond retrieval limits without chunk duplication

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. More than 25 apartments are visible; at least one record has multiple chunks.

1. Run both queries; record N and confirm N>25 and a multi-chunk record exists.

   Expected: The fixture is suitable; no multi-chunk record means the duplication check is Blocked.

2. Send the supplied prompt in a new chat. Compare the answer with the database.

   Expected: The answer states exactly N, without approximately or a 25/100 cap; each record is counted once. Count-only may have zero citations/chunks; this is not an error or missing data.

Neo4j total

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j multi-chunk fixture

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

Prompt 1

```text
@include:world-central How many apartments are there in the apartments collection in total? Count every record visible to me, without any date filter.
```

### O02-07 — OR within one field and AND across different fields

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Stored field labels are exactly Bedrooms and Deck; values 2, 3 and 7 exist. Check the vocabulary.

1. Check the vocabulary and run the query for Bedrooms 2 or 3 together with Deck 7; record N.

   Expected: Values exist and N>0. If Deck is stored differently, adapt the full label/value in both prompt and query and record the substitution.

2. Send the supplied prompt in a new chat and compare the total.

   Expected: The count equals N: (Bedrooms=2 OR Bedrooms=3) AND Deck=7. Other decks and bedroom values are excluded; duplicate records are not summed.

Neo4j field vocabulary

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

Neo4j expected total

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

Prompt 1

```text
@include:world-central How many apartments in the apartments collection match these fields: Bedrooms: 2; Bedrooms: 3; Deck: 7? Repeated Bedrooms values mean OR; Deck is an additional AND filter. Do not apply a date filter.
```

### O02-08 — Five listed examples do not replace the exact total

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. More than five records have Bedrooms: 2.

1. Run the query and record N>5. In a new chat ask for five examples and the full total.

   Expected: The answer separates exact total N from the five displayed examples.

2. Open each displayed source and check Bedrooms: 2.

   Expected: Five distinct records are shown and each satisfies the filter; sources do not contain other bedroom values. Five is not reported as the total.

Neo4j expected total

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

Prompt 1

```text
@include:world-central In the apartments collection, how many records have Bedrooms: 2? State the exact total and show only five examples. Do not apply a date filter.
```

### O02-09 — Numeric filter combined with text fallback

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Special apartments fixture has Bedrooms: 2 and Port: Seward, Alaska, with no exact Port: Seward anywhere in the same visible collection. This tests the mechanism and does not assume real apartments have Port. Missing fields mean Blocked; do not add them to production data.

1. Check the Port vocabulary and both counters: exact Seward must be zero and mixed must be N>0.

   Expected: The fixture actually requires token match only for Port.

2. Send the supplied prompt in a new chat and compare the total.

   Expected: The answer is N rather than an incorrect zero. If a basis is shown, Port is identified as a word/token match and Bedrooms remains exactly 2. Bedrooms: 12 records are excluded.

Neo4j Port vocabulary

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

Neo4j exact Port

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

Neo4j mixed expected total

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

Prompt 1

```text
@include:world-central How many apartments in the apartments collection match Bedrooms: 2; Port: Seward? Use the stored field lines and state if the port value required a word match. Do not apply a date filter.
```

### O02-10 — FA and Fitness Activity value aliases

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events contain both Type: FA and Type: Fitness Activity. ValueAliases maps Type / FA to Fitness Activity.

1. Check the Type vocabulary and the combined count of both values. In a new chat ask about Fitness Activity.

   Expected: Total N includes FA and the full label; neither spelling is omitted.

2. Ask for the breakdown in a separate new chat and compare with the complete vocabulary.

   Expected: FA is merged into Fitness Activity as one bucket containing both counts; other values are preserved. This check requires at most 100 distinct raw Type values.

Neo4j Type vocabulary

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

Neo4j alias expected total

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

Prompt 1

```text
@include:world-central How many records in the events collection have Type: Fitness Activity, including its configured alias FA? Do not apply a date filter.
```

Prompt 2

```text
@include:world-central Count all records in the events collection and break them down by the Type field. Do not apply a date filter.
```

### O02-11 — Bedrooms distribution and a separate no-value bucket

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Bedrooms/Deck exist and Bedrooms has at most 100 distinct values. Records without Bedrooms are required to check the missing-value tail.

1. Run the total count and distribution query; record all buckets and their sum.

   Expected: The distribution sum equals the total; multi-chunk records are not duplicated.

2. Send the supplied prompt in a new chat and compare every bucket.

   Expected: Every bucket equals the query result; (no value) contains only records with no Bedrooms field. If none exist, check the main distribution and mark the no-value subcheck Blocked.

Neo4j total

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j distribution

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

Prompt 1

```text
@include:world-central Count every record in the apartments collection and give the full breakdown by Bedrooms, including records with no Bedrooms field. Do not apply a date filter.
```

### O02-12 — Ambiguous Status does not produce a blended exact total

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events have at least two full labels ending in Status that contain Cancelled; there is no exact standalone Status label that unambiguously answers the question.

1. Run the vocabulary query. In two separate new chats send the ambiguous filter and grouping prompts.

   Expected: The answer requests a full label or names candidate fields. It does not assert a blended Booking/Publishing/Passenger/Program Status total as exact.

2. Send the clarified Booking Status prompt in a new chat and compare with its separate count.

   Expected: Only Booking Status: Cancelled is counted. If the agent resolved ambiguity itself, diagnostics must identify the concrete field; an unexplained choice is not a pass.

Neo4j vocabulary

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

Neo4j Booking Status total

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

Prompt 1

```text
@include:world-central How many records in the events collection have Status: Cancelled? Do not apply a date filter.
```

Prompt 2

```text
@include:world-central Count the events collection and break it down by Status. Do not apply a date filter.
```

Prompt 3

```text
@include:world-central How many records in the events collection have Booking Status: Cancelled? Do not apply a date filter.
```

### O02-13 — Absent field and value stored under another label

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. events contain Nation: Indonesia and no Port value Indonesia. The first part requires apartments to have no QAAbsentField label.

1. Run the apartments/events vocabulary queries. In a new chat send the QAAbsentField prompt.

   Expected: The answer explains that the field is absent and offers actual labels or clarification; it does not present zero as proven absence of records with that attribute.

2. In another new chat send the Port: Indonesia prompt. Compare with the Nation count.

   Expected: The answer explains that Indonesia is stored under Nation and corrects the filter or requests clarification. Any resulting total equals the Nation count, rather than zero from the wrong Port filter.

Neo4j apartments vocabulary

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

Neo4j events vocabulary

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

Neo4j Nation total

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

Prompt 1

```text
@include:world-central How many apartments in the apartments collection have QAAbsentField: Open? Explain which stored field supports the answer. Do not apply a date filter.
```

Prompt 2

```text
@include:world-central How many records in the events collection have Port: Indonesia? Check the actual field label in the records before stating the total. Do not apply a date filter.
```

### O02-14 — A genuine zero explains the values the field contains

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. apartments have Bedrooms, but neither exact value 99 nor a text value matching 99. The population is nonempty.

1. Run the vocabulary and Bedrooms: 99 count; confirm zero and that the field exists.

   Expected: Zero refers to a missing value of an existing field, rather than an empty collection or absent label.

2. Send the supplied prompt in a new chat.

   Expected: The answer reports zero for Bedrooms: 99 and explains actual Bedrooms values from the vocabulary. It does not claim the entire collection is empty or invent Bedrooms: 99 records.

Neo4j field vocabulary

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

Neo4j zero total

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

Prompt 1

```text
@include:world-central How many apartments in the apartments collection have Bedrooms: 99? If none match, explain which Bedrooms values the records actually have. Do not apply a date filter.
```

### O02-15 — Undeclared collections refuse exact field operations

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. On a separate profile remove only events from StructuredFieldCollections; keep world-central and apartments. Restart LocalApi. events actually contain Type: FA/Fitness Activity.

1. Save the original setting. Apply the profile without events and send the prompt in a new chat.

   Expected: Retrieval does not crash. The answer explains that exact field counts are unavailable for an undeclared collection or explicitly uses a limited enumeration without claiming completeness.

2. Restore the original collection list and restart LocalApi.

   Expected: The setting is restored; the metadata total of all events is not presented as the exact Type-filtered total.

Neo4j Type vocabulary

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

Prompt 1

```text
@include:world-central How many records in the events collection have Type: Fitness Activity? I need an exact total, not a sample. Do not apply a date filter.
```

### O02-16 — Date window filters record metadata

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Visible events have createdAtUtc values both inside and outside September 2026; an Event Date body field is not createdAtUtc metadata. For zoneless sources compare literal UTC as configured.

1. Run the total and September queries; record Nsept and Nall and confirm 0<Nsept<Nall.

   Expected: The fixture distinguishes the window from the whole collection.

2. Send the supplied prompt in a new chat and compare the count.

   Expected: The answer is Nsept. fromDate is inclusive and toDate exclusive. The basis is the record createdAtUtc timestamp, not dates of programs/events inside its text.

Neo4j all events

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September events

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central How many records in the events collection have their own record timestamp from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive? Use the metadata createdAtUtc, not an event date written in the body.
```

### O02-17 — authorEmail is honored even with counts disabled

Source: PR 386.

Prerequisites: Separate profile with RecordCountsEnabled=false. A visible apartments collection has two distinct authors including qa-oct02-author@example.test. If another source/collection has real authors, replace source/collection/email in both queries and the prompt. No authors means Blocked.

1. Find the fixture with the query and set Neo4j authorEmail and authorEntityIds parameters. Use resolved entityIds when the author can be resolved; otherwise use []. Run the count.

   Expected: Author records exist, and other authors have records for the exclusion check.

2. On the counts-disabled profile send the prompt in a new chat; check the author of every source.

   Expected: Only records by the requested author are listed. Other authors do not appear in list_items. An empty answer for a nonempty count or ignored authorEmail is Fail. Restore the profile.

Neo4j author fixture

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

Neo4j author expected total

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

Prompt 1

```text
@include:world-central Show the latest five records in the apartments collection authored by qa-oct02-author@example.test. Use authorEmail and do not apply a date filter.
```

### O02-18 — Counts respect instance and scope grants

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Corporate users A/B have different grants to shared world-central instance/scope. A-only and shared records exist. Each user has confirmed allowedInstanceIds/allowedScopeIds/UserEntityId. Use the same data snapshot. This does not validate counts of private in-memory mail.

1. Run the total count with A parameters, then B parameters; record NA and NB and confirm they differ.

   Expected: Expected totals use the exact access scope of those users; unknown allow-lists mean Blocked.

2. Sign in as A and B in separate sessions. Send the same prompt as each user and compare answers.

   Expected: A receives NA and B receives NB. B sees no titles/examples of inaccessible records. An unrestricted admin database count is not used as B expected result.

Neo4j per-user total

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central How many apartments in the apartments collection are visible to me in total? Do not apply a date filter.
```

### O02-19 — More than 100 values: other values differs from no value

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. logbooks have more than 100 distinct Port values and records with no Port; logbooks is declared. The query uses the first Port field in HAS_CHUNK.i order.

1. Run the full distribution; separately record (no value), the first 100 non-null buckets ordered by records DESC / value ASC, and the remainder sum.

   Expected: There are more than 100 populated values; the others tail is positive and missing values are separate.

2. Send the supplied prompt in a new chat. Compare the total, both tails and listed buckets.

   Expected: Records with rare populated Port values belong to (other values), not (no value). Both tails equal the database, and listed buckets plus tails equal total. The model may shorten the display, but must not merge the tails; inspect available diagnostics for the complete output.

Neo4j logbooks total

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'logbooks'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j full Port distribution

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

Prompt 1

```text
@include:world-central Count every record in the logbooks collection and break the result down by Port. State separate counts for other values outside the displayed breakdown and records with no Port field. Do not apply a date filter.
```

### O02-20 — COUNT reaches the answer on an ordinary follow-up

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true. Bedrooms 2/3 and Deck 7 exist. The first turn must return records/carry-forward, rather than only a number.

1. Run the N query for Bedrooms 2/3 and Deck 7. In a new chat send the first prompt and wait for a complete answer with sources.

   Expected: The records establish apartments carry-forward context.

2. Send the second prompt in the same chat; compare N and available follow_up diagnostics.

   Expected: The answer uses full N for the original Bedrooms 2/3 restriction plus Deck 7, rather than only five prior sources. Zero count-only chunks do not force web retrieval. If only a fresh search ran, the ordinary-follow-up branch remains Blocked.

Neo4j expected total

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

Prompt 1

```text
@include:world-central Show five apartments in the apartments collection with Bedrooms: 2 or Bedrooms: 3. Do not apply a date filter.
```

Prompt 2

```text
And how many of those have Deck: 7 in total? Count all matching records, not just the five examples.
```

### O02-21 — COUNT survives a follow-up redirect to wider search

Source: PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. Unified follow-up is enabled. Visible apartments have Bedrooms: 2. A port context exists. Branch coverage requires responseSource=search:redirected-followup or redirect diagnostics; absence is not proof of this branch.

1. Run the Bedrooms: 2 count. In a new chat send the port-visits prompt and wait for an answer with sources.

   Expected: Carry-forward exists for a different collection.

2. Send the second prompt in the same chat; check redirect diagnostics and the total.

   Expected: When redirected, the answer equals the fresh Bedrooms: 2 count and preserves COUNT notes. Old port context does not filter apartments. Without a redirect the answer can be checked, but redirect coverage is Blocked.

Neo4j apartments expected total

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

Neo4j port-visits fixture

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'port-visits'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central Show five records from the port-visits collection for September 2026, with their stored record timestamps.
```

Prompt 2

```text
Now switch to a different topic: how many records in the apartments collection have Bedrooms: 2? Search the whole apartments collection, without any date filter or port filter.
```

### O02-22 — A new topic does not inherit an old date window

Source: PR 393; PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. For PR 393 set UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true; SearchAgent:Unified:Provider=openai with an already configured working OpenAI model; confirm tool_api=responses via server diagnostics. Selecting only the Desktop answer model is insufficient. port-visits have window records and apartments have records outside it.

1. Run the all-apartments and September-apartments counts; they must differ. In a new chat send the first three prompts sequentially.

   Expected: The conversation accumulates a restricted period context with real records. Wait for each answer before the next prompt.

2. Send the fourth apartments prompt in the same chat. Compare the answer and tool arguments with the full population.

   Expected: The answer covers all apartments without inherited fromDate/toDate. Unneeded dates are semantically null/absent on the Responses path, not September values. Any count equals the all-record total. A provider error is an environment failure, not evidence that the fix works.

Neo4j all apartments

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September apartments

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'apartments'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September port-visits

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'port-visits'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central Show five port-visits records whose own record timestamp is from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive.
```

Prompt 2

```text
What ports are represented in those records?
```

Prompt 3

```text
Show two more port-visits records from that same record timestamp window.
```

Prompt 4

```text
Now a different topic: how many apartments are there in the apartments collection in total?
```

### O02-23 — An explicit reference to the previous period preserves dates

Source: PR 393; PR 386.

Prerequisites: Updated LocalApi and DesktopApp; an active accessible world-central connector; Retrieval:RecordCountsEnabled=true; required collections declared in StructuredFieldCollections. Configure Neo4j access parameters as described in the shared setup. Chat uses internal retrieval. Missing required fixture means Blocked. For PR 393 set UnifiedAgentEnabled=true and UnifiedFollowUpEnabled=true; SearchAgent:Unified:Provider=openai with an already configured working OpenAI model; confirm tool_api=responses via server diagnostics. Selecting only the Desktop answer model is insufficient. port-visits have window records and apartments have records outside it. events have timestamps inside and outside the window.

1. Run all-events and September-events counts; confirm different totals. In a new chat send the first prompt.

   Expected: A completed answer establishes the explicit timestamp window.

2. Send the same-period follow-up in the same chat. Check tool dates and the total.

   Expected: fromDate=2026-09-01T00:00:00Z and toDate=2026-10-01T00:00:00Z are retained and the count is Nsept. Nullable parameters do not remove required date context. Nall is not returned.

Neo4j all events

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
RETURN count(DISTINCT d) AS expected_total;
```

Neo4j September events

```cypher
MATCH (d:DataItem)
WHERE d.source = 'world-central' AND d.collectionId = 'events'
  AND ((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))
  AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')
RETURN count(DISTINCT d) AS expected_total;
```

Prompt 1

```text
@include:world-central Show five records in the events collection whose own record timestamp is from 2026-09-01T00:00:00Z inclusive to 2026-10-01T00:00:00Z exclusive.
```

Prompt 2

```text
And how many records in the events collection are there in total for that same record timestamp period?
```

## Cleanup, execution and reporting

Restore changed config in finally or use isolated preconfigured servers. Remove only test-owned chat sessions through the existing fixture cleanup / DELETE /chat/sessions/{sessionId} (ChatWrite); do not delete source records or other users' sessions. Restore the Desktop feedback endpoint. Run cases independently, keeping within-case prompts sequential.

Use project commands after inspecting its package/config. On this Windows workspace prefer `npx.cmd playwright test <actual-spec-path> --list` for discovery, and `npx.cmd playwright test <actual-spec-path>` for runtime. TypeScript compilation and `--list` are structural evidence only. If fixtures/auth/servers are unavailable, report exactly which tests were skipped/Blocked; never call the suite passed merely because tests were listed.

Attach one sanitized record per case: build evidence, configuration arm, user alias, oracle count/buckets, prompt sequence, answer, routing proof where required, observed status, and cleanup outcome. Preserve all 20 IDs even if hybrid or infrastructure cases are blocked. Do not add tests asserting invented HTTP endpoints or unrelated response-shape details.
