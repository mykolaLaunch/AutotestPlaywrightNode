# Compare with C response timing benchmark

Status: Draft

## BENCH-01 — Run source cases across Matanga, ChatGPT, and Claude

- Priority: High
- Scope: Local Windows benchmark; one question per new chat and provider
- Preconditions:
  - The 30 source rows in `documentation/compare_with_c/cases.md` match `testCases/compare-with-c-ai-search-cases.json`.
  - Matanga Local API and authentication are available.
  - ChatGPT and Claude Desktop are open on prepared new chats with Gmail, Google Drive, and Slack connected.
  - The Windows desktop remains unlocked and the benchmark apps are not used manually during the run.
- Test steps:
  1. Set `CASE_COUNT` in `tests/ui/desktop-chat-timing-benchmark.spec.ts` (default 30).
  2. Run the new spec from the IDE.
  3. For each case in source order, send its question to Matanga through `POST /chat`, then to ChatGPT Desktop with plugin mentions, then to Claude Desktop without mentions.
  4. Record each provider's complete response duration and append the case result to the run's JSONL log.
  5. Between cases, open a new ChatGPT chat and a new Claude chat.
  6. After the final case, inspect the run summary.
- Expected results:
  - Each case has a distinct ID, question, and expected answer copied from the source table.
  - Each completed case has three positive response durations in Matanga, ChatGPT, Claude order.
  - Matanga timing starts immediately before `POST /chat` and ends after parsing its full response.
  - Desktop timing starts immediately before Send and ends when Stop has disappeared for three seconds.
  - A JSONL result is written after every attempted case. The summary contains per-case durations and count, mean, median, P90, and total for each provider.
  - A failure records the partial case and stops before another question is sent into an uncertain chat state.
- Automation candidate: Yes
- Notes / data needs:
  - The first chats must be prepared manually. The New chat control is selected by accessibility name, with screenshot-based coordinates as a fallback for the shown app layouts.
  - This benchmark reports speed. The source's expected answers are retained in the log; automated answer correctness assessment is outside this scenario.
