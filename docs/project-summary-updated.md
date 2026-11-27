# Project Summary (AI-Oriented)

## 1. Product Overview
- **Product name:** Launch.AI
- **Purpose:** Local-first assistant that unifies personal/work data sources into a private, searchable memory and provides contextual answers/actions.
- **Primary domain:** Personal knowledge management + connector ingestion + retrieval/LLM assistance.
- **Main problem solved:** Consolidate distributed data (email, chat, files) into one private, queryable system that can answer and act locally.

### High-level description
Launch.AI runs a local desktop app and background services to ingest data from connectors (Gmail, Slack, Drive, local files), store it in Postgres/Neo4j, and serve chat/retrieval via a LocalApi. A separate hosted Proxy handles OAuth token exchange for Google/Slack.

---

## 2. Users and Roles
List all user types interacting with the system.

| Role | Description | Permissions / Capabilities |
|------|------------|---------------------------|
| End user | Individual using desktop app and local services | Connect sources, configure settings, chat, view status |
| Admin / Operator | Runs local services and config | Configure DB/Neo4j, secrets, models, ports |
| External OAuth provider | Google/Slack platforms | Grant/refresh access tokens |

---

## 3. Main User Flows
Describe the most important user journeys.

### Flow: Connect a data source
- Entry point: Desktop App > Connectors
- Steps: Select connector -> OAuth or settings form -> Save -> Instance becomes active
- Expected outcome: Connector instance created, tokens stored, ingestion begins
- Dependencies: LocalApi, Proxy (for OAuth), Postgres, secret store

### Flow: Ingest and search data
- Entry point: AgentHost running in background
- Steps: Connector fetches data -> chunking/embedding -> store in Neo4j/Postgres -> retrieval
- Expected outcome: Data is searchable and used for answers
- Dependencies: AgentHost, Neo4j, ONNX models, Postgres

### Flow: Ask a question in chat
- Entry point: Desktop App chat
- Steps: Send query -> LocalApi retrieval/LLM routing -> answer with optional citations
- Expected outcome: Contextual answer based on local data and/or external knowledge
- Dependencies: LocalApi, LLM provider, retrieval stack, prompt templates

### Flow: Manage prompt packages/templates
- Entry point: Settings > Prompts
- Steps: Create/update/delete package or template -> export/import JSON
- Expected outcome: Templates available in chat input menu
- Dependencies: LocalApi, Postgres

---

## 4. System Architecture (as observed from code)
- Frontend: Avalonia Desktop App (`src/Apps/DesktopApp`)
- Backend: .NET 8 services (LocalApi, AgentHost, Proxy)
- API type (REST / GraphQL / other): REST (LocalApi + Proxy)
- Data storage: Postgres + Neo4j, local raw storage
- External services: Google OAuth/Drive/Gmail, Slack OAuth, optional LLM providers

### Notes
- Hybrid: local-first with a small hosted Proxy for OAuth token exchange.
- LocalApi exposes Swagger and chat/admin endpoints.
- AgentHost applies Postgres migrations and runs ingestion/reconciliation.

---

## 5. Project Structure
Describe important folders and responsibilities.

### Key modules
| Module | Responsibility | Important files |
|--------|----------------|----------------|
| `src/Api/LocalApi` | Local REST API for OAuth, admin, chat, prompts | `Program.cs`, `Controllers/*`, `appsettings.json` |
| `src/Api/Proxy` | Hosted token exchange/refresh | `Program.cs` |
| `src/Apps/AgentHost` | Background ingestion | `appsettings.json` |
| `src/Services/*` | Connector plugins + ingestion/retrieval/prompting | Connector projects |
| `src/Adapters/*` | Neo4j, embeddings, rerank, LLM clients | Adapter projects |
| `src/Platform/*` | Postgres, config, logging, plugins | EF migrations, utilities |

---

## 6. API Overview (if applicable)

### General
- Auth mechanism: OAuth for external providers; local API uses localhost access.
- Common response format: JSON (varies by endpoint).
- Error handling pattern: HTTP status codes; details depend on controller.

### Important endpoints (high level)
| Method | Endpoint | Purpose |
|--------|----------|--------|
| POST | `/oauth/{provider}/start` | Start OAuth with PKCE |
| GET | `/oauth/callback/{provider}` | OAuth callback handling |
| GET | `/admin/connectors/definitions` | List connector metadata and settings schema |
| POST | `/admin/connectors/rescan` | Rescan plugins |
| GET/POST/PUT/DELETE | `/admin/instances` | Manage connector instances |
| POST | `/chat` | Chat question with retrieval |
| POST | `/chat/attachments` | Upload attachments |
| GET | `/health` | Health check |
| GET/POST | `/prompt-packages` | Prompt package CRUD |

See `E:\Launch\playwright_node\docs\api-overview.md` for full endpoint inventory.

---

## 7. Data Model / Business Entities
List main entities used in the system.

| Entity | Description | Key fields |
|--------|------------|-----------|
| ConnectorDefinition | Installed connector plugin | id, name, version |
| ConnectorInstance | User-configured connector | id, connector_id, status, settings_json |
| ConnectorState | Per-shard sync state | shard_id, cursor_json, last_success_utc |
| RawContentItem | Raw metadata | source, external_id, timestamps |
| RawAttachment | Attachment metadata | mime_type, filename |
| Entity/Profile | Graph entity for people/projects | entity_id, identifiers, profile |

---

## 8. Configuration & Environment
- Required environment variables: Not explicitly required; config in appsettings.
- Config files: `src/Api/LocalApi/appsettings.json`, `src/Apps/AgentHost/appsettings.json`.
- Feature flags: Retrieval, web search, reranker provider via config.
- Test environments (dev/stage/prod): Not defined in repo; local-first default.

### Setup notes
- Requires Postgres and Neo4j running locally.
- Requires ONNX models under `~/.launchai/models`.
- LocalApi listens on `http://localhost:5198` and `https://localhost:5199` by default.
- Proxy API required for Google/Slack OAuth token exchange.

---

## 9. External Integrations
List all integrations.

| Service | Purpose | Risk |
|--------|--------|------|
| Google OAuth | Gmail/Drive/Calendar token exchange | High |
| Slack OAuth | Slack connector token exchange | High |
| Postgres | Metadata and connector state | High |
| Neo4j | Graph/vector retrieval | High |
| ONNX models | Embeddings and rerank | Medium |
| LLM providers (OpenAI/Google/Anthropic/Ollama) | Answer and agent tools | Medium |

---

## 10. Existing Test Coverage
- Types of tests present:
- unit: Present in current testing project under `tests/` (not inspected).
- integration: Present in current testing project under `tests/` (not inspected).
- e2e: Present in current testing project under `tests/` (not inspected).
- Test framework(s): Not reviewed (tests not inspected).
- Playwright usage: Not reviewed (tests not inspected).
- Coverage observations: Not assessed.

### Gaps
- Test coverage not evaluated due to separate testing project.

---

## 11. Testing Risks
List risks relevant for QA.

- Complex business logic: Retrieval routing, follow-up orchestration, prompt templates.
- Hidden dependencies: ONNX model files, Neo4j availability, Proxy API.
- State-related issues: Connector state sync, entity resolution caches.
- Async / timing issues: Ingestion concurrency, background workers.
- External API instability: Google/Slack OAuth and rate limits.
- Data consistency risks: Postgres vs Neo4j sync, raw attachments.
- Auth / permission risks: OAuth callback mismatches, token refresh failures.

---

## 12. Automation Strategy (Suggested)
What should be automated first.

### High priority
- Ingestion smoke tests with known fixtures.
- Chat retrieval with citations and answer logs.

### Medium priority
- Prompt packages CRUD and import/export.
- Image parsing paths (OCR vs visual)
- Follow-up queries using cached context.

### Low priority
- UI polish and optional settings variants.

---

## 13. Good Candidates for Automation
List specific features or endpoints.

- Feature: LocalApi admin endpoints
- Why: Core management surface for all connectors
- Suggested approach: Contract tests + integration with seeded DB

- Feature: `/chat` with `includeAnswerLog`
- Why: Critical for retrieval correctness and debugging
- Suggested approach: Golden test cases with stable fixtures

- Feature: Connector settings schema UI
- Why: Dynamic data sources and dependencies are error-prone
- Suggested approach: Schema-driven UI tests with mocked endpoints

---

## 14. Test Data Strategy
- How test data is created: Seed Postgres and Neo4j with known fixtures.
- Reusable fixtures: Known connector payloads, static documents and images.
- Data isolation strategy: Per-test tenantId or clean DBs.
- Cleanup strategy: Reset DBs and raw storage paths between runs.

---

## 15. Observability & Debugging
- Logs: Serilog to console and rolling files (`logs/launchai*.log`).
- Error tracking: Not specified.
- Traces: Not specified.
- Available debugging tools: Swagger UI for LocalApi, structured logs, answer logs.

### Notes
- Answer logs include routing and step diagnostics.

---

## 16. Flaky / Risky Areas
- OAuth redirects and browser-based flows.
- Background ingestion concurrency.
- LLM provider variability and timeouts.
- External API rate limits.

---

## 17. Constraints & Limitations
- Requires local Postgres and Neo4j.
- Proxy service needed for some OAuth flows.
- ONNX models must be installed for embeddings/rerank.
- Some LLM adapters are scaffolded/planned, not fully wired.

---

## 18. Assumptions & Unknowns
List anything unclear.

- Assumption: Existing API overview in `E:\Launch\playwright_node\docs\api-overview.md` is up to date.
- Needs clarification: Exact auth rules for LocalApi endpoints.
- Needs clarification: Test framework and coverage live in a separate project.

---

## 19. Recommendations for AI Agents
Instructions for future automated agents.

- Start with `README.md`, `CHANGELOG.md`, and `docs/CONNECTOR_SCHEMA.md` in `E:\LaunchAi`.
- Review `src/Api/LocalApi/Program.cs` and `src/Api/Proxy/Program.cs` for API surface and DI.
- Use `E:\Launch\playwright_node\docs\api-overview.md` as endpoint inventory.
- Avoid modifying product code unless explicitly requested.
- Keep QA artifacts in `E:\Launch\playwright_node\docs`.
- Treat tests as external to this repo unless instructed otherwise.

---

## 20. Summary for Test Generation
Short actionable summary.

- Critical flows: ingestion, chat retrieval.
- Critical endpoints: `/admin/*`, `/chat`, `/chat/attachments`.
- Highest risks: OAuth/token refresh, Neo4j availability, ONNX models, retrieval routing.
- Suggested first tests: ingestion smoke, chat retrieval with answer log.
