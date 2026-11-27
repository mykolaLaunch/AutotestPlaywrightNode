# S30 Corporate API coverage

Sources: `documentation/s30/api-playwright-handoff-2026-09-30.md` and the matching sections of `documentation/s30/manual-test-plan-2026-09-30.html`.
Implementation requested by the user. These existing seven cases are the test design; this document records their automation scope and data requirements.

| ID | Priority | Automated steps and expected result | Data / environment |
| --- | --- | --- | --- |
| S30-05 | High | Compare the full active list with PostgreSQL; check two offset pages and a keyset page, ordering, ownership, distinct IDs, both incomplete cursor variants, invalid limit/offset, and the 500-row cap. | Corporate admin with ChatRead. Reuse existing data; create and delete only the missing QA sessions to reach six. |
| S30-06 | High | Compare archive pages with PostgreSQL, check archived flags, descending updated time/ID, distinct IDs, invalid limit/offset and the cap. | Reuse existing archives; create, archive and delete only missing QA sessions to reach three. |
| S30-07 | High | Discover an owned conversation in PostgreSQL, compare full and paged message IDs, chronology, citation identities and attachment links. Check foreign cursor, invalid inputs, 500-row cap and exclusion of answerLogJson/searchVector. | Owned conversation with at least five messages, citation and attachment; another owned conversation with a message. Missing real message fixture is Blocked. No message bodies enter reports. |
| S30-08 | High | Read raw Brotli bytes and decode once; compare with the response without Accept-Encoding; validate arrays, cap, lack of compression in the second response and compact JSON. | Nonempty owned sessions, Corporate token. Uses Node HTTP transport because Playwright decompresses responses. |
| S30-09 | High | Check UI and OpenAPI 404 on Production with Swagger disabled, availability on a separate enabled server, and startup log evidence for both configurations. | Two Corporate test servers and two startup logs; explicit URLs and paths. No automatic server restart/configuration changes. |
| S30-19 | High | Discover an indexed DataItem with embedding and two NEXT edges in Neo4j; send the same benchmark POST twice; require positive chunks and valid metrics. The first call adds one hop-cap warning; the second adds none. | Fresh isolated Corporate LocalApi with Hops=3 and RerankerTelemetry=true; its log and RetrievalAdmin. No hard latency threshold. Missing fixture/environment is Blocked. |
| S30-22 | High | Warm the claim cache with one user's token; deactivate that exact dedicated user through SCIM; the immediately following GET with the same token must return 401/403. Restore active state in finally and verify access. | Explicit isolated SSO user ID and SCIM service token. Dedicated user must have no unrevoked API keys (including expired ones), because SCIM deactivation revokes them. Never use the main admin as the subject. |

All seven tests are independently runnable. Credentials come from environment variables or the existing AuthTokenProvider; no secret values belong in this document, code, logs or traces.
PostgreSQL reads contain only bounded metadata and IDs. Neo4j reads contain bounded fixture metadata and the short indexed seed text used in memory as the query; seed text is never attached or logged.

## Environment variables

- Common: existing `API_BASE_URL`, `AUTH_*`, `DB_*`, `NEO4J_*`; optional `S30_ACCESS_TOKEN` overrides admin token acquisition.
- S30-07: optional `S30_07_SESSION_ID` chooses a specific owned conversation.
- S30-09: `S30_09_DISABLED_BASE_URL`, `S30_09_ENABLED_BASE_URL`, `S30_09_DISABLED_LOG_PATH`, `S30_09_ENABLED_LOG_PATH`.
- S30-19: `S30_19_ISOLATED=true`, `S30_19_LOG_PATH`; optional `S30_19_BASE_URL`, `S30_19_SOURCE` (default navigator), `S30_19_QUERY`. The gate confirms a fresh isolated server with Hops=3/telemetry enabled, not the existence of graph data; graph data is discovered live.
- S30-22: `S30_22_ISOLATED=true`, `S30_22_USER_ID`, `S30_22_SCIM_TOKEN`; optional `S30_22_BASE_URL`, `S30_22_ACCESS_TOKEN`. Without a user token override the existing AuthTokenProvider requests role user once.

Run one case: `npx.cmd playwright test tests/api/s30-corporate-regression.spec.ts --grep S30-05 --reporter=line`.

## MCP availability during implementation

Both configured MCP servers failed their initialization handshake. Docker Engine is available, but DATABASE_URI and the NEO4J_* variables expected by MCP are absent from the Codex host process. The existing test helpers use the already configured project environment instead. This is an explicit alternative, not MCP execution evidence. To activate MCP later, start Codex from the shell with the required host variables set, as described in AGENTS.md.
