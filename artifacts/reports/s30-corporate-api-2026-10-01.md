# S30 Corporate API execution

Scope: the seven HTTP cases requested in `documentation/s30/api-playwright-handoff-2026-09-30.md`, with the matching HTML plan as the test design. The other HTML UI/integration cases are outside this API spec.

Spec: `tests/api/s30-corporate-regression.spec.ts`.
Design and setup: `qa/test-cases/s30-corporate-api.md`.
Database helper: `src/testing/repositories/S30CorporateDbRepository.ts`.

## Environment and evidence

- Target: `https://localhost:5199`; `/auth/mode` returned Corporate and `/auth/me` verified the existing admin role. Authentication reused AuthTokenProvider and the project's configured AUTH variables.
- Both DB MCP initialization handshakes failed. Docker Engine 29.6.1 is available, but DATABASE_URI/NEO4J_URI/NEO4J_USERNAME/NEO4J_PASSWORD/NEO4J_DATABASE are absent from the Codex host process. This run is not MCP evidence.
- Existing DBTool and Neo4jTool were used explicitly instead. PostgreSQL connection is read-only with bounded metadata queries and a statement timeout; Neo4j uses executeRead. No direct SQL/Cypher writes were performed. Temporary session setup/cleanup used the product API, as recorded below.
- Live PostgreSQL information_schema confirmed chat.session/message/message_citation/message_attachment/attachment and their relevant columns. Neo4j metadata confirmed DataItem, Chunk, HAS_CHUNK and NEXT; the S30-19 discovery query found an indexed navigator document with embedding and two NEXT edges (instanceId 1). Seed text and document contents were not printed or attached.
- Corporate API data and configured databases matched for the tested session IDs and ownership. Credential values are omitted from code, console and report; trace is off for this spec.

## Execution

Command: `npx.cmd playwright test tests/api/s30-corporate-regression.spec.ts --workers=1 --reporter=line,json --output "$env:TEMP\s30-corporate-regression-results"`.

Result: **3 passed, 0 failed, 4 skipped/Blocked**; Playwright reported 9.9 seconds. The JSON result bundle was read after execution to verify each verdict and skip reason.

| Case | Verdict | Runtime evidence / blocker |
| --- | --- | --- |
| S30-05 | PASS | 262 active owned sessions matched PostgreSQL. Offset/keyset pages were correct and distinct; the cursor retained microsecond precision. All four invalid requests returned 400; limit=501 returned 200 and the correctly ordered available list. No test sessions were needed. |
| S30-06 | PASS | One archive existed. Two QA sessions were created/archived by API to reach three. Archive pages matched PostgreSQL, retained order/flags, and invalid requests returned 400. Both created session IDs were deleted successfully in finally. |
| S30-07 | Blocked | No owned conversation with >=5 messages, a citation and an attachment was found by the bounded discovery query. Message pagination/child-row assertions were not executed. |
| S30-08 | PASS | Five rows returned. Raw Brotli response was 481 bytes, decompressed once; the uncompressed response was 1566 bytes, had no Content-Encoding and contained compact JSON with matching IDs. This is wire-format evidence, not a general performance benchmark. |
| S30-09 | Blocked | Two separately configured Corporate URLs and their startup logs were not supplied. |
| S30-19 | Blocked | Real graph data was found. Fresh isolated Hops=3/telemetry-enabled LocalApi and its current log were not supplied. No benchmark request or warning verdict was claimed. |
| S30-22 | Blocked | Dedicated isolated SSO user ID and SCIM service token were not supplied. No user was deactivated. |

## Structural validation and limits

- Isolated strict TypeScript compilation passed. Playwright discovery found exactly seven independently runnable tests.
- IDs are compared as decimal strings/BigInt; large JSON integers are preserved before JSON.parse. Timestamp comparisons retain fractional precision and the cursor sends the server's exact timestamp.
- Session/message metadata is bounded to 5000 rows and child metadata to 20000 rows. Larger fixtures require adjusting the bounds; they are never silently truncated into a PASS.
- The present lists contain fewer than 500 rows. limit=501 acceptance, ordering and maximum-size assertions were verified; actual truncation of a >500-row fixture was not exercised.
- S30-09/S30-19/S30-22 have environment gates from the supplied handoff. S30-19 validates the warning after the first request and verifies no additional warning after the second. S30-22 uses the same warmed subject token, SCIM active=false, an unrevoked-key guard and restoration in finally.
- The gated branches are implemented and compiled but not live-validated on their required special environments. No service settings were changed and no service was restarted by this run.

Next runs: supply only the fixture/environment variables listed in `qa/test-cases/s30-corporate-api.md` for the blocked cases, then run each ID with `--grep`.
