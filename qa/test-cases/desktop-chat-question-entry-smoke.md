# Desktop chat question entry smoke test

Status: Draft

## DUI-01 — Insert the connector question into prepared Claude and ChatGPT chats

- Priority: High
- Scope: Local Windows Desktop UI smoke test
- Preconditions:
  - Windows desktop is unlocked.
  - Exactly one Claude window and one ChatGPT window are running.
  - Each application has a new chat open.
  - Gmail, Google Drive, and Slack connectors are already connected and enabled for both chats.
  - Each application shows an empty chat composer in the prepared new chat.
  - No modal, approval request, update dialog, or generated response is open.
- Test steps:
  1. Run the focused Playwright desktop UI test from the IDE gutter button or execute the spec with one worker.
  2. Let the test restore Claude and insert the configured question into the prepared chat composer.
  3. Let the test restore ChatGPT and insert the same question into the prepared chat composer.
- Expected results:
  - Claude is restored and contains the exact configured question in its chat composer.
  - ChatGPT is restored and contains the exact configured question in its chat composer.
  - The question is not submitted in either application.
  - The helper verifies that the focused composer contains the exact question instead of reporting success after an unverified paste.
  - The Playwright attachment identifies the two matched application windows, composer focus strategy (`uia`, `uia-tab`, or coordinate fallback), and input strategy in Claude → ChatGPT order.
- Automation candidate: Yes
- Notes / data needs:
  - This training case intentionally stops before submission. Response completion detection and timing will be added after the window/input proof of concept is confirmed.
  - If multiple top-level windows match one application, close the extra windows before running the test.
