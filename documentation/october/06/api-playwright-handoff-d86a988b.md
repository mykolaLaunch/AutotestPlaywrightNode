# PR 399 / d86a988b — Playwright API test authoring prompt

Create tests for the cases below, using `cases-d86a988b.json` as the authoritative inventory and the English Qase CSV as the human-readable contract. Scope is first parent e12b6f2d -> d86a988b only. This commit changes Desktop, not the server endpoint. Keep every case independently runnable with its own owned test session/fixtures; use case IDs in titles and functional sections in `test.describe`. Do not silently replace a manual assertion with an API assertion. No application tests were executed when preparing this document.

## Setup and fixture gates

Discover the existing Playwright repository authentication/DB/HTTP abstractions before coding. Configure `BASE_URL` from the running test deployment and use its existing auth helper (ChatWrite policy). Never print authorization headers, cookies, tokens or connection strings. Separate Corporate users A/B are required only for D86-23. Local configurations may have a null message owner and an empty feedback owner; identify effective feedback ownership from the active user/provider and stored row rather than inventing a username. Use isolated fixture data and read-only SQL assertions; any fixture write/cleanup must be restricted to the test-owned session. Missing auth, database visibility, fault injection, receiver, worker gate or required revision is a reported Blocked precondition, never a passed test. Adopt the repository's existing mechanism for such skips with a clear reason.

Use bigint IDs as decimal strings for routes and database checks. For JSON sessionId (a .NET long), preserve the integer exactly; use a lossless serializer or validated raw decimal insertion into JSON, never `Number(id)` for unsafe values. Do not quote a numeric long unless the active API explicitly accepts that contract. Parse SSE JSON IDs without precision loss too. Fixture manifests may provide pre-created IDs and retained revisions if the test harness lacks lossless stream creation.

Create a separate owned session per variant with the copy-ready prompt below. POST `/chat/stream` with `{query: PROMPT, sessionId: null, retryLatest: false}`. Parse SSE frames at blank lines, including multiline data, `event: session` and terminal markers, with a bounded overall timeout. Retain `sessionId`, `assistantMessageId`, `answerRevision` from the session event. Treat `event: error` as a failure even on HTTP 200. Wait for stream completion and confirm the owned assistant row has the required nonempty content/status; do not begin voting just after headers/session event. Use `GET /chat/sessions/{sessionId}/messages` for history fixtures, locate the exact assistant id and retain its `answerRevision`. Create revision r2 by POSTing `/chat/stream` with `{query:"", sessionId: SESSION_ID, retryLatest:true}` only when the selected assistant is the latest; finish parsing before subsequent votes. Do not infer a specific numeric revision increment: require r2 > r for superseded.

Older-server zero fallback requires a Desktop ChatClient fixture with the field absent; an API call with an explicit zero does not establish that fallback.

## Vote endpoint and database evidence

POST `/chat/messages/{messageId}/feedback`, JSON content type, authenticated owner context:

```json
{"verdict":"up","answerRevision":0}
```

Replace zero with the retained fixture revision. For negative votes use `down`. Desktop sends only verdict and answerRevision (no comment). Await every response; ordinary success is HTTP 200 with `accepted:true` and `superseded:false`. A superseded result is HTTP 200 with `accepted:false`, `superseded:true`, `storedRevision:r2`, not a transport failure. Existing guard compares incoming revision with `chat.message_feedback.answer_revision`, not with the current message revision. Prepare and save a newer feedback revision first. Same-revision writes are last-write-wins and preserve one row per owner/message. A regenerated message alone does not guarantee superseded.

Read `chat.message_feedback` by actual owner/message and verify verdict, revision, session linkage, count and timestamp behavior. The worker may promptly clear dirty: pause only the isolated test worker for D86-22 or mark that assertion Blocked. Voting does not guarantee an immediate change in answers or retrieval tuning. Do not assert such a change.

SQL discovery and verification (edit the zero session_id after locating the exact owned session):

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

For inaccessible-target checks use owner A credentials, an isolated known B assistant, a known A user message and a verified absent id. Snapshot relevant feedback rows before/after with an authorized test DB account. Do not enumerate real other-user content.

## Desktop/service harness boundary

Avalonia is not a browser page. Playwright APIRequestContext does not prove button visibility, Popup/light-dismiss, automatic focus, file picker owner, clipboard paste, optimistic state, duplicate-click suppression, revision retained by Desktop, Retry reset or toast placement. Keep those checks in the manual plan, or invoke an existing .NET Desktop harness and attach its result. Do not present direct API success as a passed UI case.

For failure/concurrency variants, use an isolated transport proxy or .NET HttpMessageHandler scoped to the owned vote route. It must support abort, HTTP 401, HTTP 404, held response above 30s and explicit held-request release. Do not invent a product fault endpoint. Hold without forwarding for timeout, otherwise a client timeout might still have persisted the vote and need reconciliation. In a harness check MyFeedback before task completion, failed-vote rollback to null, the save-failure callback and exactly one outbound request for duplicate clicks. A different message must still start while the first request is held. Service timeout is 30 seconds; test overall timeout must allow cleanup and exceed 45 seconds.

## Report transport

Configure only the test Desktop profile `Feedback:EndpointUrl` to an isolated multipart receiver; restore it afterwards. Obtain the request from an actual Desktop report interaction. Do not send a synthetic report to the real receiver. Report transport uses its own unauthenticated/plain client and is separate from the authenticated LocalApi vote route.

Multipart parts: `report` JSON with camelCase fields; `file0`, `file1`, etc. for nonempty attachments; optional `logs` gzip and `answer_log` JSON when enabled. Header `X-Feedback-Report-Id` is reportId in N format. Cases here disable logs/answer log. Assert origin `chat-message` or `sidecar-message`, selected sessionId/messageId, description, attachmentFileNames and file bytes, as specified per case. Capture and redact any incidental identity/context in evidence. Receiver returns 200 for D86-12 and 500 for D86-25. For Not now/light dismiss assert zero receiver submissions, not zero votes. Report failure leaves a successful vote unchanged.

## Ready-to-paste chat prompts

```
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```
QA-PR399-STOP. Write a numbered list of 100 practical software testing tips, with one sentence per item. Do not search connected sources.
```

## Case-by-case instructions

All API/hybrid cases and the compatibility companion are listed below. Each section reproduces the English conditions, steps/results, data and SQL from the same case inventory. Manual-only cases remain in HTML/Qase and require Desktop interaction.

### D86-03 — Rate a cancelled answer with retained text

Mode: hybrid. Suite: 01 Eligibility.

Preconditions: Use separate owned test conversations in main chat and Sidecar; DesktopApp from d86a988b, working LocalApi and ChatWrite. Use the long question in test data and stop generation after text appears, before it completes.

1. Send the long question. Once text appears, press Stop and wait for streaming to stop. Locate the message using the SQL queries.

   Expected: A persisted assistant message has id > 0, nonempty text and status=cancelled. If no text was retained, retry; an unavailable cancelled fixture is Blocked.

2. Click Good response on the stopped answer.

   Expected: Rating is available because cancelled counts as IsComplete. The thanks line appears; the API accepts up for the selected id/revision.

Data / command:

```text
QA-PR399-STOP. Write a numbered list of 100 practical software testing tips, with one sentence per item. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Use an owned persisted cancelled, nonempty assistant fixture. POST up with its retained revision; assert accepted=true and one owner/message feedback row. API acceptance alone does not prove Desktop eligibility; retain the manual Stop/button check.

### D86-04 — Thumbs up saves the vote

Mode: hybrid. Suite: 02 Voting.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar.

1. Click Good response once.

   Expected: The icons are replaced by a check and Thanks for your feedback!; no report dialog opens.

2. After the request finishes, locate the answer and feedback using SQL; compare with the captured Desktop request.

   Expected: POST targets the selected message_id with verdict=up and the displayed revision; HTTP 200 accepted=true. One row exists for feedback_owner/message_id with verdict=up.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: POST up for an owned completed assistant. Assert HTTP 200 {accepted:true,superseded:false}; compare body revision with fixture/history revision and persist one row. Capture the actual Desktop request separately to prove its retained revision; APIRequestContext does not exercise the UI.

### D86-05 — Thumbs down followed by Not now

Mode: hybrid. Suite: 02 Voting.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar.

1. Click Bad response without selecting Report.

   Expected: The down save starts immediately and Report this response? opens with Not now and Report.

2. Click Not now and check the database row.

   Expected: The prompt closes and the thanks line remains. The down vote is saved once. No separate Feedback report is submitted.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: POST down and assert accepted=true plus one down row. An isolated Feedback receiver must see zero report submissions during the manual Not now flow. API-only voting cannot prove popup behavior.

### D86-06 — Light dismiss of the report prompt

Mode: hybrid. Suite: 02 Voting.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar.

1. Click Bad response. Once the prompt opens, click empty chat space outside the popup.

   Expected: The prompt closes without opening Feedback; the thanks line is visible.

2. Check SQL and the test report receiver request count.

   Expected: Down is stored. Dismissing the popup neither withdraws the vote nor submits a report.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Assert the down vote persists while the isolated report receiver records zero submissions. The light-dismiss interaction requires Desktop evidence.

### D86-12 — Submit a report for the selected message

Mode: hybrid. Suite: 03 Feedback dialogs.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. Feedback:EndpointUrl points to an isolated test multipart receiver returning 200; do not use the production receiver.

1. Locate message_id/session_id with SQL. Click Bad response then Report; select an available category, enter QA-PR399 report and attach TXT. Disable Include logs and Include answer log.

   Expected: The form is filled for the selected answer and Submit is enabled.

2. Click Submit, wait for success and inspect the received multipart.

   Expected: The report part has description=QA-PR399 report, origin=chat-message or sidecar-message and the correct sessionId/messageId; file0 contains TXT. A success view/dialog appears. Down remains a separate chat.message_feedback row.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
Attachment: fixtures/QA-PR399.txt
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Use an isolated multipart receiver and record the actual Desktop submission. Assert JSON report fields, X-Feedback-Report-Id, file0 filename and bytes; exclude logs and answer_log for this case. POSTing a synthetic multipart only checks the receiver and cannot prove Desktop target/attachment binding. Vote persistence is checked separately.

### D86-13 — Unreachable vote API restores buttons and permits retry

Mode: hybrid. Suite: 04 Failures and concurrency.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. A controlled network proxy scoped to the vote route is required; do not stop the team server.

1. After generating the answer, configure the proxy to abort POST /chat/messages/{id}/feedback. Click Good response and wait for the failure.

   Expected: The optimistic thanks line returns to rating buttons. Couldn't save your feedback. appears; for Sidecar the toast is in the main window.

2. Restore the route, rate the same answer again and check SQL.

   Expected: The retry succeeds; the thanks line stays and one up vote is stored.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Inject a connection abort only at the Desktop vote transport. Verify rollback/toast in Desktop or MessageRatingService harness, then restore and POST successfully. APIRequestContext transport errors alone do not validate UI rollback.

### D86-14 — Expired authorization and missing endpoint

Mode: hybrid. Suite: 04 Failures and concurrency.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. The proxy can return 401 or 404 on the vote route; run these as separate variants.

1. Return 401 for one Good response click and wait for failure. Repeat with 404 in a separate conversation.

   Expected: Both variants clear the vote, restore both buttons and show Couldn't save your feedback. Sidecar uses the main window toast.

2. Remove the override, ensure valid authorization and retry voting.

   Expected: A successful request shows the thanks line again; the previous rejection does not block retry.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

Implementation and evidence boundary: Stub HTTP 401 and 404 separately at the Desktop transport; assert MessageRatingService clears MyFeedback and invokes the toast callback. API calls that merely receive 401/404 are insufficient to close the Desktop case. Do not expose tokens; do not invalidate a real shared account.

### D86-15 — Vote save timeout

Mode: hybrid. Suite: 04 Failures and concurrency.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. The proxy holds the vote request for more than 30 seconds without forwarding to the backend; a timer is available.

1. Hold the request, click Good response and start timing.

   Expected: The thanks line appears before the server responds; the UI remains responsive.

2. Wait about 30 seconds with a small scheduling allowance. Restore the route and retry voting.

   Expected: The client timeout restores buttons and shows the error toast; retry succeeds. A late held response does not change the new click state.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

Implementation and evidence boundary: Hold the Desktop transport beyond MessageRatingService VoteTimeout=30s without applying the first vote. Use an overall test timeout above 45s. Assert rollback/toast and successful retry in a Desktop/service harness, not just request timeout in Playwright.

### D86-16 — Duplicate click guard and independent concurrent votes

Mode: hybrid. Suite: 04 Failures and concurrency.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. Prepare two answers A/B; the proxy holds the A vote until an explicit release.

1. Click Good response on A; while its request is held, attempt another A click and click Bad response on B then Not now.

   Expected: A immediately shows thanks; the second A click sends no second request. B remains available and its request is sent independently of A.

2. Wait for B to finish, then release A; check request counts and SQL.

   Expected: Exactly one POST targets A and one targets B. A=up and B=down; both answers show thanks.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Use held-in-flight MessageRatingService transport plus two Desktop messages. Count per-message requests, attempt duplicate A call before release and verify B starts while A is pending. Direct parallel API votes do not exercise the frontend guard or command concurrency.

### D86-17 — Vote retains history revision without a vote-time read

Mode: hybrid. Suite: 05 Revision and session.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. The answer was regenerated and has answer_revision > 0. It is unrated in this opening.

1. Switch to another conversation and reopen the test conversation; record the revision from history GET and SQL.

   Expected: The expected answer is displayed with buttons available. Its DTO answerRevision matches expected revision r.

2. Start capture only after history loads and click Good response.

   Expected: The vote body contains answerRevision=r. Between click and POST there is no new GET to determine the latest revision. The thanks line stays.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: GET /chat/sessions/{sessionId}/messages to prepare r>0; capture actual Desktop POST after reopening and prove no vote-time revision read. APIRequestContext can validate the fixture and POST contract, not how Desktop retained the DTO.

### D86-18 — Retry resets rating and uses the streamed revision

Mode: hybrid. Suite: 05 Revision and session.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar.

1. Rate the latest answer up, wait for save, then click its Retry and wait for the regenerated answer.

   Expected: The new answer offers rating buttons again; the old thanks state is not carried over.

2. Record assistantMessageId/answerRevision from the regenerated answer session SSE; click Bad response then Not now. Check the request and SQL.

   Expected: POST uses the id and revision of the newly displayed answer. The final down vote belongs to that new revision.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: On an owned session POST /chat/stream with query="", sessionId and retryLatest=true. Parse session SSE and wait for terminal completion, rejecting event:error even with HTTP 200. Then POST down at that retained revision. Actual Retry reset and Desktop capture remain manual/harness assertions.

### D86-19 — Superseded vote stays acknowledged without overwriting

Mode: hybrid. Suite: 05 Revision and session.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. A second API client uses the same owner. Desktop displays an old unrated answer at revision r. Do not reload this conversation during preparation.

1. Record the displayed id/r. With the second client regenerate the latest answer and wait for r2>r; save down at r2 and verify accepted=true and SQL.

   Expected: Feedback already stores down with feedback_revision=r2. If Desktop updates to r2, restore a stale-view fixture; without it the case is Blocked.

2. In Desktop click Good response on the old answer r. Inspect the API response and SQL.

   Expected: POST carries r; HTTP 200 accepted=false, superseded=true, storedRevision=r2. Desktop keeps thanks without an error toast; SQL still has down/r2.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Strict order: retain r; regenerate and await r2>r; POST down/r2 and verify persistence; only then POST up/r. Assert {accepted:false,superseded:true,storedRevision:r2} and unchanged feedback row. Guard compares stored feedback revision, not chat.message.answer_revision; regeneration alone is not sufficient. Manual/service harness proves silent acknowledgment.

### D86-20 — Reopen or switch sessions resets UI vote state

Mode: hybrid. Suite: 05 Revision and session.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. Sidecar has two test contexts with distinct confirmed session_id values.

1. Vote up and wait for save. In main chat switch away and reopen. In Sidecar switch to the second context/session and return to the first.

   Expected: The original answer shows buttons again. Another session thanks state is not carried over. The up row remains in SQL.

2. Vote down on the same answer and select Not now. Check SQL.

   Expected: SQL has one owner/message row with verdict changed to down at the same revision; thanks is shown.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: POST up then down at the same revision sequentially, assert one row and last-write-wins down. API has no MyFeedback read-back; reopened Desktop DTOs start unrated. Session-switch reset must be checked in Desktop.

### D86-22 — API vote contract and single owner/message row

Mode: api. Suite: 07 API contract.

Preconditions: An isolated owned assistant fixture has confirmed session_id/message_id/revision/feedback_owner. Working ChatWrite; the tuning worker is paused on the test environment for the dirty check.

1. Capture SQL before the test. POST up with the fixture revision and await the response.

   Expected: HTTP 200, accepted=true, superseded=false; one row has up and the expected owner/session/message/revision.

2. POST down at the same revision and compare SQL.

   Expected: The same feedback_id has verdict=down and dirty=true; created_utc is unchanged and updated_utc does not decrease; no second row exists. If the worker is not paused, dirty is not verified.

Data / command:

```text
{"verdict":"up","answerRevision":0}
{"verdict":"down","answerRevision":0}
Replace 0 with the retained fixture revision.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Implement both sequential POSTs as written; parameterize bigint IDs without JavaScript Number precision loss. The dirty assertion requires the isolated worker gate; absence is Blocked, not a product failure.

### D86-23 — API rejects invalid verdict and inaccessible targets

Mode: api. Suite: 07 API contract.

Preconditions: User A has ChatWrite; fixtures include A assistant, A user message, B assistant and a confirmed nonexistent message_id. SQL snapshots are available in the test environment.

1. POST verdict=neutral to A assistant; separately POST up to A user message, B assistant and the nonexistent id. Await each response.

   Expected: Neutral returns 400. Each inaccessible or non-assistant target returns 404.

2. Compare feedback SQL before/after for all target IDs.

   Expected: No feedback rows were inserted or changed. The check does not require exposing another user private content.

Data / command:

```text
{"verdict":"neutral","answerRevision":0}
{"verdict":"up","answerRevision":0}
Replace 0 with the relevant fixture revision.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

```sql
-- Replace the four zeros with A-assistant, A-user, B-assistant, and candidate absent IDs.
-- Run before and after D86-23 using an authorized test DB connection.
SELECT id, session_id, role, owner_id, answer_revision
FROM chat.message WHERE id IN (0, 0, 0, 0) ORDER BY id;
SELECT id, owner_id, session_id, message_id, verdict, answer_revision,
       dirty, created_utc, updated_utc
FROM chat.message_feedback WHERE message_id IN (0, 0, 0, 0)
ORDER BY message_id, owner_id;
-- The absent ID must have no message row; the three known fixture IDs must be present.
-- Missing visibility of known rows is Blocked, not evidence of absence.
```

Implementation and evidence boundary: Use separate A/B authenticated contexts. Validate 400 for invalid verdict and 404 for user/foreign/missing messages, and no DB mutation. Corporate fixture isolation is required; do not use a real other user account.

### D86-24 — Older-server revision default compatibility

Mode: unit. Suite: 08 Compatibility.

Preconditions: A controlled SSE/history fixture omits answerRevision and a .NET DesktopApp unit runner is available; separate session/history variants.

1. Exercise a session SSE and history row without answerRevision using the ChatClient fixture, then pass the result into voting.

   Expected: The DTO/event defaults to revision=0; voting sends answerRevision=0 without a deserialization exception.

2. Run ChatClientFeedbackTests, ChatMessageVoteTests and MessageRatingServiceTests; save the execution result.

   Expected: Fallback, CanRate, optimistic ordering, duplicate-click guard, rollback and superseded are verified. Only a successful runtime runner closes this case.

Data / command:

```text
dotnet test tests/Unit/Launch.Ai.Tests.Unit.csproj --filter "FullyQualifiedName~ChatClientFeedbackTests|FullyQualifiedName~ChatMessageVoteTests|FullyQualifiedName~MessageRatingServiceTests"
```

Implementation and evidence boundary: This needs a C# ChatClient/MessageRatingService harness or the existing unit tests. Sending revision=0 directly from Playwright cannot prove Desktop defaulting. Keep it a companion gate, not an API-only replacement.

### D86-25 — Report submission failure does not withdraw the vote

Mode: hybrid. Suite: 03 Feedback dialogs.

Preconditions: Use a separate owned test conversation for each variant. DesktopApp from d86a988b, working LocalApi and ChatWrite permission. Send the question in test data and wait for the answer to finish. Repeat in the main chat and Sidecar. An isolated Feedback receiver returns 500 while the vote API works.

1. Click down then Report, select a category and enter QA-PR399 report failure, disable log collection and click Submit.

   Expected: A report submission error is shown; no success view appears.

2. Close the form, check SQL and reopen Feedback using the existing message action.

   Expected: The down vote stays saved and thanks remains; the form reopens. The report failure does not trigger another vote POST.

Data / command:

```text
QA-PR399-TEST. Explain in two short sentences why automated tests are useful. Do not search connected sources.
```

```sql
SELECT s.id AS session_id, s.title, s.owner_id, s.origin, s.created_utc
FROM chat.session s
WHERE EXISTS (SELECT 1 FROM chat.message m
              WHERE m.session_id = s.id AND m.role = 'user'
                AND m.content LIKE 'QA-PR399-%')
ORDER BY s.created_utc DESC LIMIT 50;
```

```sql
-- Replace 0 with the session_id from discovery. Restrict to your test session.
WITH p AS (SELECT 0::bigint AS session_id)
SELECT m.id AS message_id, m.session_id, m.owner_id AS message_owner,
       m.role, m.status, m.answer_revision AS message_revision,
       f.id AS feedback_id, f.owner_id AS feedback_owner, f.verdict,
       f.answer_revision AS feedback_revision, f.dirty,
       f.created_utc AS feedback_created_utc, f.updated_utc AS feedback_updated_utc
FROM chat.message m JOIN p ON m.session_id = p.session_id
LEFT JOIN chat.message_feedback f ON f.message_id = m.id
ORDER BY m.created_utc, m.id, f.owner_id;
```

Implementation and evidence boundary: Receiver returns 500 only for the multipart report. Capture one down vote and one failed report, assert persisted down unchanged and no extra vote. Error display and reopen require Desktop evidence.

## Execution and completion

Keep existing requested cases in one focused spec if that is the local repository convention, with independent fixture gates and no test-order dependencies. Attach sanitized request paths, retained revisions, response bodies, exact fixture IDs, UTC times and DB assertion results. Keep manual/harness evidence separate from API execution. Discovery/listing and TypeScript compilation are structural checks only. Restore all proxy rules and receiver configuration in finally blocks, clean only owned fixtures and record unresolved Blocked assertions. A test is complete only when its actual expected results have evidence.
