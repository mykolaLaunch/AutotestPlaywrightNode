## Changelog
Release notes and version history

### 1.0.1.0 - 2026-03-21

Multi-Step Retrieval: Combined Architecture

- Merged the best of the planner-based (dev) and agent-based (experimental) retrieval approaches into a unified `SearchOrchestrator` architecture. All query types now benefit from intelligent routing, speculative parallel execution, and adaptive search refinement.

Query Categorization & Routing

- New LLM-based `QueryCategorizer` classifies queries into `single`, `collection`, `sequential`, or `direct` categories using a data-aware prompt that includes connected sources context.
- Categorizer fires in parallel with all other components — adds no latency to the pipeline.
- Self-referencing queries ("who am I?", "where do I live?", "what did I work on?") are always routed to retrieval, never classified as direct.
- Pure general knowledge questions ("what is quantum computing?") and greetings are correctly routed to direct/external without unnecessary data searches.

Speculative Parallel Execution

- Collection and sequential agent paths fire speculatively at t=0, before the categorizer resolves. When the categorizer picks the winner (~700ms), the losing path is cancelled.
- Single-topic queries use a planner-seeded agent: the planner extracts structured filters (dates, sources, authors), executes the initial search, then the agent refines with 1-2 follow-up searches.
- Planner runs in parallel with agent paths; single-topic agent starts as soon as planner completes. Collection/Sequential queries never wait for the planner (planMs=0).
- Direct queries exit immediately with zero planner/agent work.

Agent Tool-Calling Infrastructure

- `IToolCallingLlmClient` interface added to `OpenAiLlmClient` — full streaming tool-call support with accumulator-based argument parsing for parallel tool execution.
- `SearchToolExecutor` with `ConcurrentDictionary` dedup cache prevents duplicate searches across parallel tool calls. Request-scoped cancellation via `RequestLifetime`.
- Three specialized agent prompts: single-topic (2 iterations, planner seed), collection (3 iterations, mandatory per-topic follow-ups), sequential (4 iterations, dependency chain resolution).
- `AgentSummary` captured from agent's final text turn — injected as reasoning context into the answer prompt (equivalent to dev's Reason step without extra LLM call).
- User identity injected into all agent prompts — agents can resolve "my messages", "what I sent" to the current user.
- Available data item types injected into agent prompts — agents use exact types (`drive_file`, `slack_message`) instead of generic ones.

Probe Search

- Fast vector-only search (~50ms) runs at query start. Results feed into the planner prompt as "Preliminary Data Probe" context, helping the planner avoid `external` for data-related queries.
- Probe results also seed the single-topic agent path, saving one search turn.

Planner Improvements

- Planner `list_data_items` with a `searchQuery` contradiction detected and overridden to `hybrid_search` in `SanitizeStep` — fixes inconsistent routing for ambiguous queries.
- `onEmpty` conditional fallback: when a filtered retrieve step returns 0 results, the orchestrator automatically retries with broadened filters (removes time/source/author constraints). Auto-injected by `SanitizeStep` for any step with tight filters.
- Probe results visible in planner prompt — reduces `external_only` misclassification.
- Entity profile fallback: when entity profile lookup fails, retries with first name only (catches "Andrei Maliukov" → "Andrei" when the graph has a different name variant).

Infrastructure

- `CachingSecretStore` wraps any `ISecretStore` with TTL cache (5 min) and cross-process invalidation via signal file. Critical for agent loops that read API keys 10-20x per query.
- `IRetrievalExecutor` extracted as injectable interface from internal `RetrievalExecutor` class. Shared by both `StepOrchestrator` (planner path) and `SearchToolExecutor` (agent path).
- `PersonaPrompt` field added to `PromptOptions` — allows customizing the assistant's personality between system and instruction prompts.
- `SearchOrchestrator` — unified entry point for all retrieval routing. `RetrievalService` is now a thin coordinator (normalize → delegate).
- OpenAI response DTOs consolidated into `OpenAiModels.cs` — removed duplicate private classes from `OpenAiLlmClient`.
- `StatusEventBuffer` for speculative execution — buffers status events per path, replays winning path's events to client.
- `SanitizeDateRange` allows future dates up to 1 year ahead (calendar events use event start time as `CreatedAtUtc`).

Diagnostics & Answer Log

- `AnswerLogRouting` — categorizer result, probe top score/hit count, routing decision, categorizer latency (ms), probe latency (ms).
- `AnswerLogAgent` — LLM turns, tool calls, total/tool execution time, partial flag, agent summary, per-step tool call details.
- `AnswerLogStep.HasOnEmpty` — indicates whether a step has broadening fallback configured.

Configuration

- `SearchAgent` config section: `Categorizer.Provider/Model/TimeoutMs`, `ProbeK`
- Agent loop settings: `MaxChunksPerToolCall`, `DefaultLimitInitial/FollowUp`, `ContextTokenBudget`
- Sufficiency thresholds: `MinChunkCount`, `MinChunkScore`, `MinTopicDiversity`, `MinSequentialToolCalls`
- `Enabled` and `SpeculativeEnabled` flags removed — categorizer + speculative always active.

How to test: Open the desktop app, start a new chat session, and try these queries. Verify the answer quality, cited sources, and response time.
- **Single-topic search**: Ask "What did Roman say about the sprint?" → The answer should reference specific Slack messages from Roman about sprints, with inline citations. The response should arrive faster than before due to the agent refinement pipeline.
- **Multi-topic collection**: Ask "What has each team member been working on this past month?" → The answer should cover multiple team members with per-person sections. Expect data from multiple sources (Slack, calendar, Drive). Should be noticeably more comprehensive than previous versions.
- **Multi-step sequential**: Ask "Who is Tony and what projects is he working on? Also, did anyone mention deadlines?" → The answer should address both questions with specific project names and deadline references from the data.
- **General knowledge (no search)**: Ask "What is quantum computing?" → Should answer from general knowledge quickly without searching your data. No citations expected.
- **Self-referencing**: Ask "Who am I?" or "Tell me what you know about me" → Should return information about you from your connected data (profile, activity, mentions). Must NOT give a generic "I don't know who you are" response.
- **Ambiguous work topic**: Ask "Tell me about game possible enhancements" → Should search your data and find relevant discussions. Must NOT respond with generic game design advice — should cite specific team discussions if they exist.
- **Person profile**: Ask "Tell me about Tony Dobbs" → Should return a detailed profile synthesized from all data mentioning Tony, including role, activities, and projects.
- **Browsing with date filter**: Ask "Show me emails from last week" → Should return a list of recent items with dates and sources. Verify the date range matches last week.
- **Future calendar events**: Ask "What meetings do I have next week?" → Should find upcoming calendar events. Previously these were missed due to date clamping.
- **Author-specific search**: Ask "What did Vitalii work on this month?" → Should find messages/activities by Vitalii with correct author attribution.
- **Greetings**: Say "Hello, how are you?" → Should respond conversationally without searching data. Fast response expected.
- **Technical topic search**: Ask "What are the issues with the installer?" → Should find specific technical discussions from your team's Slack messages about installer problems.
- **Comparison**: Ask "Compare what Tony and Roman have been working on" → Should return a structured comparison with information about both people from the data.
- **Single word**: Type just "bugs" → Should interpret as "tell me about bugs" and return relevant bug-related discussions from your data.
- **Non-English**: Ask "Tell about project Launch AI" → Should understand and search for Launch AI project information regardless of query language.

Desktop App Redesign

- Added Slack channel picker with categories & search

How to test:

- Connect Slack verify channel picker shows categories (public/private/DM/archived)
- Search channels, toggle individual + bulk "All" per category
- Save and re-open instance — verify selections persist
- Check compact mode on instance settings page (Manage button opens full picker)
- Test non-Slack connectors still work (no regressions in schema form)

Slack Plugin: Chronological Import Order

- Slack message import now processes messages in strict chronological order (newest messages first) across all selected channels. The connector enumerates new messages per channel, merges them into one global list, sorts by message timestamp (descending), and imports the most recent messages before older ones.

How to test:
- Add or send new Slack messages in multiple channels with different timestamps.
- Start a new import or trigger a re-import in the desktop app.
- Verify the newest Slack messages are processed and appear before older ones, regardless of channel.
- Enable verbose logging for the Slack plugin to verify messages are being enumerated, sorted, and imported in the correct order.

File System Plugin: Chronological Import Order

- Files are now imported in strict chronological order (newest files first). The plugin enumerates all files in the configured directory and processes them in descending order by last modified or creation time, ensuring the most recently updated files are always imported before older ones.

How to test:

- Add or modify several files in the connected folder with different modification dates.
- Start a new import or trigger a re-import in the desktop app.
- Observe that the newest files (by last modified or creation time) are processed and appear in the app before older ones.
- Confirm by checking logs the import order matches file modification times (newest first).

IMAP Plugin: Chronological Import Order

- IMAP email import now processes messages in strict chronological order (newest emails first) across all folders. The plugin enumerates all new messages in every folder, sorts them globally by sent/received date (descending), and imports the most recent emails before older ones, regardless of folder.

How to test:

- Add or receive new emails in multiple IMAP folders, including nested folders or folders with duplicate names.
- Start a new import or trigger a re-import in the desktop app.
- Observe that the newest emails (by sent/received date) are processed and appear in the app before older ones, regardless of which folder they are in.
- Enable verbose logging for the IMAP plugin to verify that messages are being enumerated, sorted, and imported in the correct order.

Gmail Plugin: Chronological Import Order

- Gmail plugin now processes messages in strict chronological order (newest emails first). The plugin enumerates all messages in the connected account, sorts them globally by received date (descending), and imports the most recent emails before older ones. This ensures that the newest Gmail messages are always processed first, improving sync reliability and consistency.

How to test:
- Add or receive new emails in your Gmail account.
- Start a new import or trigger a re-import in the desktop app.
- Observe that the newest emails (by received date) are processed and appear in the app before older ones.
- Enable verbose logging for the Gmail plugin to verify that messages are being enumerated, sorted, and imported in the correct order.

Google Calendar Plugin: Chronological Import Order

- Google Calendar plugin now imports calendar events in strict chronological order (newest events first) across all calendars in the connected account. The shard enumerates events per calendar (handling pagination), aggregates events from all configured calendars, then sorts the combined event list by event start time (descending) and ingests newest events first.

How to test:
- Create or modify events in multiple Google calendars with different start times (older and newer).
- Start a sync or trigger a re-import in the desktop app.
- Verify the newest events (by event start time) are processed and show up before older ones.
- Include events with Drive attachments and verify attachments are downloaded and attached to the saved payload.
- Enable verbose logging for the Google Calendar plugin to verify that events are being enumerated, sorted, and imported in the correct order.

----

### 1.0.0.9 - 2026-03-15

Entity Knowledge Synthesis

- New background worker that automatically builds and maintains knowledge profiles for entities (people, projects, organizations) by synthesizing information from all mentioning data items. Profiles include a structured summary, source breakdown, and optional embedding for semantic search.
- Incremental updates — only new mentions since the last synthesis are processed, using `lastSynthesizedUtc` as the watermark. Entities become stale when `updatedAtUtc > lastSynthesizedUtc`.
- Rolling synthesis for large mention sets — when mentions exceed the LLM context window, they're split into segments processed sequentially. Each segment's output becomes the running profile for the next, preserving all accumulated knowledge.
- Profile embedding — synthesized profiles are optionally embedded via ONNX for future semantic similarity search over entity knowledge.
- Producer-consumer architecture — one producer polls for stale entities, N independent consumers synthesize in parallel via a bounded Channel. A slow entity (many mentions, multiple segments) doesn't block other consumers from picking up the next entity.
- Configurable: `MaxDegreeOfParallelism`, `MaxMentionsPerSynthesis`, `MaxInputTokens`, `MaxOutputTokens`, `PollIntervalSeconds`, `BatchSize`, `SystemPrompt`, `Provider`, `Model`, `EmbedProfile`.

Provider-Agnostic LLM Access for Entity Services

- Entity extraction (`LlmEntityExtractionService`, renamed from `OpenAiEntityExtractionService`) and entity synthesis now use `ILlmClientFactory` for provider-agnostic LLM access. Both services support OpenAI, Anthropic, Google, and Ollama via the `Provider` config field.
- Removed `ApiKeySecretRef`, `BaseUrl`, `HttpTimeoutSeconds` from `EntityResolutionOptions` — these are now handled by the centralized `Llm` config section.
- Removed `IsAvailableAsync` from `IEntityExtractionService` — redundant now that LLM availability is managed by the factory.

Configuration Changes

- Added `Llm` section to AgentHost config (matching LocalApi) with all providers: OpenAI, Anthropic, Google, Ollama
- Added `EntitySynthesis` section: `Enabled`, `PollIntervalSeconds`, `BatchSize`, `MaxMentionsPerSynthesis`, `MaxDegreeOfParallelism`, `Provider`, `Model`, `MaxInputTokens`, `MaxOutputTokens`, `EmbedProfile`, `SystemPrompt`
- Added `SummaryEnabled`, `MaxSinglePassTokens`, `SegmentTokens` to `EntityResolution`
- Added `MaxDegreeOfParallelism` to `EntityResolutionWorker`
- Added `EntitySynthesis` to `RunningServices`
- Removed `QueryPlanning` section from AgentHost config (not used in this project)

Internal

- Merged `Neo4jGraphStore.FoundationStubs.cs` and `SearchAttempt.cs` into `Neo4jGraphStore.cs`
- New graph store methods: `GetEntitiesNeedingSynthesisAsync`, `GetMentioningDataItemsAsync`, `UpsertEntityProfileAsync`, `GetEntityProfileAsync`
- New models: `EntityForSynthesis`, `DataItemMention`, `EntityProfile`

How to test:

1. **Synthesis worker**: Start AgentHost with entity resolution enabled and ingest content from at least one connector. After entity resolution completes for several data items, the synthesis worker should automatically start building profiles. Check logs for "Synthesizing entity" and "Synthesis complete" messages.

2. **Query synthesized profiles**: Once profiles are built, run the LocalApi project and send POST requests to `/chat` with `"includeAnswerLog": true`. Test these queries:
   - "Tell me about [person name]" → should use `entity_profile` retrieve kind and return the synthesized profile in the answer. Check the answer log for the step with `entity_profile` kind.
   - "What do you know about [project name]?" → same as above for non-person entities.
   - "Who is [person name] and what have they been working on?" → should use `entity_profile`, answer should include role, activities, and sources from the synthesized profile.
   - "Summarize everything about [person name]" → should use `entity_profile`, not `hybrid_search` or `list_data_items`.
   - If the entity has no synthesized profile yet, the system should fall back to `hybrid_search` for the entity's mentions — check the answer log for the fallback.

3. **Incremental update**: After initial synthesis, ingest more content mentioning an already-synthesized entity. The worker should detect the entity as stale (new `updatedAtUtc > lastSynthesizedUtc`) and re-synthesize with only the new mentions, updating the existing profile.

4. **Reset and re-test**: Run this Cypher query to reset all profiles: `MATCH (e:Entity) WHERE e.synthesis IS NOT NULL SET e.synthesis = NULL, e.lastSynthesizedUtc = NULL, e.sourceBreakdownJson = NULL, e.profileEmbedding = NULL`. The worker should re-synthesize all entities on the next poll cycle.

----

### 1.0.0.8 - 2026-03-12

Desktop App Redesign

- Full UI overhaul: new color palette, typography, custom controls, LaunchAI branding and connectors with instance management in the sidebar.

Connector setup flows:

- Folder-based (file-system): consent → folder picker → success overlay → instance page
- OAuth (Gmail, Google Drive, Slack): consent → browser → post-OAuth settings → success overlay → instance page
- Non-OAuth (IMAP): consent → schema form → success overlay → instance page

How to test:
- Local Files: Click Connect → consent dialog → select folder → success overlay with instance page behind → Continue → instance page shows folder, badge, imported count. Click Manage on "File formats to sync" → filter picker with search and tri-state checkboxes.
- Gmail: Click Connect → consent dialog → Google sign-in → post-OAuth settings overlay (labels, backfill) with instance page behind → Save → success overlay → Continue → instance page reflects settings.
- Google Drive: Click Connect → consent dialog → Google sign-in → post-OAuth settings overlay (shared drive selector hidden for personal accounts) → Save → success overlay → Continue → instance page.
- Slack: Click Connect → consent dialog → Slack sign-in → post-OAuth settings overlay (All/None/Custom sync mode) → Save → success overlay → Continue → instance page shows workspace name.
- IMAP: Click Connect → consent dialog → schema form (server, port, credentials) → Save → success overlay → Continue → instance page.
- All connectors: edit instance settings → Cancel/Save footer appears only when changed. Instance badge reflects live status: Connected, Importing (with spinner), Paused, Auth Required, Error.

Google Calendar Connector

- New Google Calendar connector plugin added (`google-calendar`) with OAuth authorization flow and account onboarding.
- Calendar event ingestion implemented, including event metadata (title, organizer, attendees, and start/end time).
- Google Drive-backed calendar attachments are now downloaded and parsed when supported, then stored with event payloads.

How to test: Open the desktop app, find the Google Calendar connector in the left sidebar, and click `Connect`. Then follow the on-screen instructions to create a Google Calendar connection and set up filtering rules. After the connection is created, make sure it imports events.

Multi-Step Query Orchestration

- The assistant can now decompose complex queries into multiple retrieval and reasoning steps. Queries that combine data from different sources, require intermediate analysis, or mix personal data with general knowledge are broken into a step plan (DAG) and executed with dependency awareness. Single-step queries (the vast majority) take the existing fast path with zero overhead.
- Three step types are supported: `retrieve` (graph search), `reason` (intermediate LLM call using prior step results), and `external` (LLM call for general knowledge without local context).
- The query planner uses a structured decision tree to select the correct retrieval kind: `hybrid_search` for topic-specific queries, `list_data_items` for browsing by filters (author, source, time), `entity_profile` for person/project overviews, `count` for counting, and `aggregate` for breakdowns.
- Entity vs. user identity is correctly handled — when a query mentions a person by name (e.g., "Tony", "Roman"), the planner treats that person as the subject, not the current user. Only "my"/"me"/"I" refer to the current user.
- Dependency chains work end-to-end: e.g., "Summarize my Slack conversations and find related emails" produces a 3-step plan — retrieve Slack → reason (extract topics) → retrieve emails (using topics from prior step).
- Reasoning context from intermediate steps is passed to the final LLM answer, giving it analytical insights alongside raw retrieved data. Chunks from all retrieve steps are merged, deduplicated, and cited with the standard [C1], [C2] mechanism.
- Step error handling: failed steps are marked with a `Failed` flag and excluded from downstream processing. If all dependencies of a reason/external step failed, that step is skipped. If all steps return nothing, an external fallback step is auto-executed so the LLM can still provide a useful answer.
- Transient failure retry: all step types (retrieve, reason, external) retry once on transient errors using the same parameters — no filter broadening or query manipulation on retry.
- Shared retrieval pipeline: core search logic (embed → search → rerank → dedup) is extracted into `RetrievalExecutor`, shared by both single-step `RetrievalService` and multi-step `StepOrchestrator`.
- Adaptive limits: root steps use `DefaultLimitInitial` (default 20), dependent steps use `DefaultLimitFollowUp` (default 6). Global token budget with soft (70%) and hard (85%) limits prevents context explosion across multiple steps.
- Enhanced answer log diagnostics: `ReasoningContext`, `ResolvedSearchQuery`, `Failed` flag, and per-step `DataItems` (capped at 20) are now included for debugging and analysis.

How to test: Run the LocalApi project and send POST requests to `/chat` with `"includeAnswerLog": true`. Test these query patterns and verify the answer log step plans:

- **Hybrid (personal + general)**: "Identify the top 3 technical challenges we are having and recommend 2 potential approaches based on industry best practices" → should produce `list_data_items` → `reason` (2 steps). Check that s1 retrieves items and s2 has a reason instruction.
- **Broad analytical**: "What has each team member been working on this past month?" → should produce `list_data_items` (with time filter) → `reason`. Verify time range covers past month.
- **Dependency chain**: "Summarize my recent Slack conversations and find any related emails" → should produce 3 steps: `list_data_items` (slack) → `reason` (extract topics) → `hybrid_search` (dependsOn reason step). Verify s3 has `dependsOn: ["s2"]` and `resolvedSearchQuery` is populated from the reason output.
- **Count**: "How many emails did I receive last week?" → single step with `count` kind and time range. Verify `sources` includes gmail.
- **Aggregate topics**: "What topics are being discussed most frequently across all my communication channels?" → `list_data_items` (no sources filter = all channels) → `reason`. Verify `sources` is omitted (not listing individual sources).
- **Entity profile (person)**: "Tell me everything you know about [person name] from our communications" → single step with `entity_profile` kind and `mentionedEntityNames`. Verify it does NOT use `hybrid_search` and does NOT map the person to the current user.
- **Entity profile (project)**: "Tell me everything about concierge gpt project" → single step with `entity_profile` kind and `mentionedEntityNames: ["Concierge GPT"]`.
- **Author browsing**: In a session where you previously asked about a person, ask "what did he mention lately?" → should produce `list_data_items` with `authorIdentifiers` (resolved from chat context) and time filter. Verify it does NOT use `hybrid_search`.
- **Pure external**: "What is the difference between microservices and monolithic architecture?" → single `external` step, strategy should be `ExternalFirst`.
- **Single-step regression**: Any simple query like "What did John say about the Q4 budget?" should still produce a single `hybrid_search` step with no multi-step overhead.

----

### 1.0.0.7 - 2026-03-06

User Identity & Personalization

- The assistant now knows who you are — your OS display name (first and last name) is automatically detected and injected into both the query planner and the answer prompt. The LLM can now resolve "my messages", "emails I sent", and "things directed at me" to your actual name. Supports macOS (NSFullUserName), Windows (GetUserNameExW), and Linux (GECOS field).
- Name variations are handled — the system recognizes that "Andrei Maliukov" (OS name) and "Andrew Malyukov @malukov.andrey" (messenger name) may be the same person. Both the planner and the answer LLM are instructed to treat obvious transliterations and spelling variants as the same user.

How to test: Ask "what messages did I send recently?" — the system should find your messages even if your name is stored differently in the data. Check the answer log system prompt for the `## Current Session` section showing your name and local time.

Query Planner Improvements

- Follow-up queries now work correctly — short confirmations like "yes", "sure", "go ahead" are no longer misclassified as `external_only`. The planner reconstructs the full intent from chat history, preserving the original retrieve kind and filters.
- Name corrections are handled — saying "I might be Andrey Malukov there" triggers re-retrieval with the corrected author name while preserving the original query's filters and retrieve kind (`list_data_items` stays `list_data_items`).
- Deterministic planning — the query planner now uses `temperature: 0` and `seed: 42` for reproducible results given the same input.
- First-message detection — chat history and summary are excluded from the planner prompt on the first message in a session, avoiding stale context from previous conversations.

How to test: Ask "what messages did I send this week?", then reply "yes, please" or provide a name correction. The follow-up should re-execute with the same retrieve kind (not switch to `external_only` or `hybrid_search`). Check the answer log query plan.

Search & Retrieval

- Fuzzy name matching — entity name resolution now uses Lucene fuzzy matching (`~1` edit distance) so "Andrei" matches "Andrey" and "Maliukov" matches "Malukov" when searching for people in the knowledge graph.
- Author filtering improved — the fallback author name filter (CONTAINS match on display name, email, username) now works on all data items, not just those without entity resolution. Previously, once entity resolution ran on an item, it could only be found via entity graph links, missing cases where the person entity wasn't properly linked.
- Browsing queries fetch more results — `list_data_items` queries now fetch up to 500 items (configurable via `MaxListDataItems`) instead of being limited to the hybrid search K value (default 25).
- Chunk count cap added — a new `MaxTotalChunks` setting (default 12) limits total chunks included in hybrid search context, preventing the LLM from being overwhelmed while still respecting the token budget.
- Context summary accuracy — the LLM now sees accurate chunk and data item counts (e.g., "Showing 12 of 30 chunks from 8 of 12 items") instead of potentially misleading data item comparisons.

How to test: Search for a person whose name has multiple spellings in the data — results should now include matches across spelling variants. Ask a browsing query like "show me emails from last week" — the answer log should show more items returned. Check the context block in answer log prompts for accurate chunk/item counts.

Infrastructure & Performance

- Neo4j lazy driver initialization — the database connection is now established on first use rather than at startup, improving application start time and resilience when the database is temporarily unavailable.
- Batch chunk insertion — chunks are now written to Neo4j in configurable batches, preventing timeouts when processing documents with many chunks.
- OpenAI reasoning model support — the `system` role is automatically mapped to `developer` for OpenAI o-series models (o1, o3, o4-mini) across all LLM calls (chat, summarization, query planning).
- Google credential auto-refresh — OAuth tokens for Google Drive and Gmail connectors are now automatically refreshed on 401 errors during long-running backfill scans, preventing sync interruptions.

How to test: Verify the application starts without errors when Neo4j is temporarily down — it should connect on the first query. Import a large document and confirm no Neo4j timeout errors in logs. If using an o-series OpenAI model, verify chat responses work without role-related errors.

Configuration Changes

- `MaxChunksPerDataItem` default increased from 3 to 5
- `MaxTotalChunks` added (default 12) — caps total chunks in hybrid search
- `MaxListDataItems` added (default 500) — caps items for list_data_items queries
- `PluginOptions.Expiration` default increased from 60 to 600 seconds

----

### 1.0.0.6 - 2026-03-04

Automatic Retrieval Strategy

- The assistant now automatically determines how to answer each query — based on retrieval quality, the system routes to one of three strategies: **ContextFirst** (answer strictly from local data), **Hybrid** (use local context first, supplement where insufficient), or **ExternalFirst** (skip retrieval, answer directly). Previously, queries with low-relevance results would still attempt a context-only answer. Now, if the top retrieved chunk scores below the configured threshold, the system supplements with the LLM's own knowledge, and if no relevant chunks are found at all, it answers externally.

How to test: Ask a question that spans both local and general knowledge (e.g., "What are best practices for the workflow described in my documents?"). The answer log should show `resolvedStrategy: Hybrid` and the response should cite local sources while supplementing with broader knowledge. Ask a purely local question (e.g., "What did John say in Slack yesterday?") — strategy should be `ContextFirst`. Ask something with no local data — strategy should be `ExternalFirst`. Check the `responseSource` field in the answer log matches the strategy.

Context Budget Improvements

- More content now reaches the LLM — the input token budget is now independent from the LLM output limit. Previously, context was capped relative to the model's output token setting (often 8K), limiting results to ~9 chunks. Now the input budget defaults to 32K tokens with a 24K context ceiling, allowing ~35+ relevant chunks to be included.
- Adaptive chunk truncation — chunks are no longer truncated when they all fit within the budget. Per-chunk truncation only activates when the total exceeds capacity, preserving full content when possible.
- Low-relevance chunks are now filtered — chunks scoring below a configurable minimum threshold (`MinChunkScore`, default 0.3) are discarded after reranking. Previously, all reranked chunks were included regardless of score, which could dilute answer quality with irrelevant content.
- Hard chunk count cap removed — the `MaxTotalChunks` setting has been replaced by the token budget as the sole limiter for how many chunks reach the LLM. This means more relevant content is included when the budget allows.

How to test: Ask a broad question that matches many documents (e.g., "What user stories make sense for the current project?"). Check the answer log — the chunk count should be higher than before (previously capped at 12). Verify that all included chunks have a score >= 0.3. Compare the answer quality: it should be more comprehensive with more relevant context available.

Diagnostics

- The answer log now includes `resolvedStrategy` — showing which strategy (ContextFirst, Hybrid, ExternalFirst) was used for each query. The SSE `answerlog_plan` event also includes this field for real-time streaming diagnostics.

----

### 1.0.0.5 - 2026-03-03

Slack Connector

- Slack message bodies are now cleaner — metadata (author name, email, channel, timestamp) was previously embedded as a text header inside each message body. This metadata is now stored in dedicated fields, so the actual message text is indexed without noise. This improves search accuracy and entity extraction quality for Slack content.
- Author usernames are now captured from Slack — the Slack user handle (e.g., `jsmith`) is extracted alongside display name and email during ingestion.

How to test: Re-sync a Slack workspace. Verify that newly ingested messages show clean text (no "Slack message / Date / Channel / Author" header block). Search for a Slack user by their username — results should include their messages.

Author Username Support (Pipeline-wide)

- Author usernames are now tracked end-to-end — usernames/handles (e.g., Slack handles) are now stored on data items in the graph, used during entity resolution to create `username` identifiers on person entities, included in author-based search filtering, and displayed in chat/sidecar prompt context as `@username`.

How to test: After re-ingesting Slack content, verify in a chat query that author attribution includes `@username`. Search or filter by a Slack username and confirm matching messages are returned. Check that entity resolution creates person entities with username identifiers.

General Knowledge Queries

- The assistant can now answer general knowledge questions without searching your data — questions like "What is quantum computing?" or "How do I make a sourdough starter?" are detected by the query planner and routed directly to the LLM, skipping retrieval entirely. This is faster and avoids irrelevant search results. Gated behind the `AllowExternalKnowledge` configuration flag (off by default).

How to test: Enable `AllowExternalKnowledge` in PromptOptions. Ask a general knowledge question (e.g., "What is the capital of France?"). The response should come quickly without search, and the answer log should show `external_only` as the retrieve kind. Then ask a personal-data question (e.g., "What did John email me about?") and confirm it still searches normally.

Search & Diagnostics

- Added ability to view and export search details as JSON file

Foundation (Internal)

- Added foundation interfaces and models for upcoming query plan extensions — `RetrieveKind` constants, `RetrievalStrategy` enum, `AggregateResult`/`EntityProfile` models, and new `IGraphStore` method stubs. No user-facing behavior change.

----

### [1.0.0.4] - 2026-02-24

Overall Project

- Added About page displaying application version and changelog
- Added centralized versioning across all projects

Google Integration Reliability

- Google Drive & Gmail connections now automatically refresh expired tokens — previously, if your Google session token expired, the sync could stop until you manually reconnected. Now the system detects the expiry and refreshes silently in the
  background.
- Google Drive & Gmail sync pacing improved — connectors now wait an appropriate interval between sync cycles, reducing unnecessary API calls and improving overall stability.

How to test: Confirm that Google Drive and Gmail connectors continue syncing without interruption over extended periods (several hours). No manual re-authentication should be needed.

Document Processing

- Word document (.docx) parsing improved — text is now extracted paragraph-by-paragraph, preserving document structure more faithfully. This means better chunking and more accurate search results for Word files.

How to test: Import a Word document with multiple paragraphs/headings and verify the content appears correctly in search results.

Performance & Stability

- Faster content processing — embedding (the step that makes your content searchable) now processes items in batches rather than one-by-one, significantly speeding up initial import of large libraries.
- Faster entity storage — entities (people, places, topics extracted from your content) are now saved to the database in batches, improving throughput during ingestion.
- Smarter resource usage — the system now automatically tunes its processing threads based on your machine's capabilities, so it runs efficiently without manual configuration.
- Entity resolution is more resilient — if the AI service is temporarily unavailable during entity extraction, the system now retries with increasing wait times instead of failing. Stalled items are automatically recovered.

How to test: Import a batch of documents (10+) and confirm they all complete processing without errors. Check that entities (people, topics, companies) are extracted and visible.

Diagnostics

- Version number now included in Agent Host logs — makes it easier for support to identify which build is running.
- More detailed processing logs — chunking, embedding, and batch processing steps now log progress, making it easier to diagnose issues if something goes wrong.

----

### [1.0.0.2] - 2026-02-19

- Added support for shared drives and "Shared with me" in Google Drive connector
- Summaries are now generated for ingested documents (inline summarization)
- Gmail attachments are now tracked with IDs for retrieval
- Added pipeline timing, streaming status and entity resolution to the desktop app UI
- Improved Google Drive connector logging for troubleshooting
- Sidecar: Ability to retrieve data from the local database
- Sidecar: Fixed emoji display in active window tracker on macOS
