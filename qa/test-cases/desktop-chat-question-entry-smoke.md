# Desktop chat question entry smoke test

Status: Draft

## DUI-01 — Compare complete Matanga, ChatGPT, and Claude response times

- Priority: High
- Scope: Local Matanga API and Windows Desktop UI smoke test
- Preconditions:
  - Matanga Local API is running and reachable through `API_BASE_URL` (default `https://localhost:5199`).
  - The configured `CHAT_AUTH_ROLE` account can authenticate and has access to the prepared Gmail, Google Drive, and Slack test data.
  - Windows desktop is unlocked.
  - Exactly one ChatGPT window and one Claude window are running.
  - ChatGPT and Claude each have a new chat open.
  - Gmail, Google Drive, and Slack connectors are already connected and enabled for both chats.
  - ChatGPT and Claude each show an empty chat composer in the prepared new chat.
  - No modal, approval request, update dialog, or generated response is open.
- Test steps:
  1. Run the focused Playwright desktop UI test from the IDE gutter button or execute the spec with one worker.
  2. Obtain the configured Matanga bearer token before starting the response timer.
  3. Send the unprefixed question to Matanga through the existing `ChatRepository` `POST /chat` flow.
  4. Stop the Matanga timer after the complete API response has been received and parsed.
  5. Restore ChatGPT and insert the configured question with the ChatGPT-only plugin mention prefix.
  6. Click the enabled Send button and start the ChatGPT response timer immediately before that action.
  7. Wait until generation starts and the Stop control is observed.
  8. Wait until the Stop control remains absent continuously for three seconds.
  9. Restore Claude and insert the same unprefixed question into its prepared chat composer.
  10. Click Claude's enabled Send button, start its timer, and wait for the same stable Stop-disappearance completion state.
- Expected results:
  - For ChatGPT only, the inserted text starts with `[@Slack](plugin://slack@openai-curated-remote) [@Google Drive](plugin://google-drive@openai-curated-remote) [@Gmail](plugin://gmail@openai-curated-remote)` so the prepared chat can resolve the required plugins.
  - Matanga and Claude receive the question without the ChatGPT plugin mention prefix.
  - Matanga returns HTTP success and a non-empty answer.
  - Matanga response time covers only `POST /chat` through complete response parsing; token acquisition is excluded.
  - ChatGPT and Claude are restored and contain their exact configured questions before submission.
  - Each desktop question is submitted exactly once.
  - The helper observes the generation state and then requires Stop to remain absent continuously for three seconds before accepting response completion.
  - Each desktop response time covers the interval from its Send action through complete response generation.
  - The helper verifies that the focused composer contains the exact question instead of reporting success after an unverified paste.
  - The Playwright attachment identifies the matched ChatGPT and Claude windows, focus/input/submit/completion strategies, UTC timestamps, and response durations in milliseconds.
  - The final console output reports Matanga, ChatGPT, and Claude durations in seconds using the same format.
- Automation candidate: Yes
- Notes / data needs:
  - The response timeout is 10 minutes because connected-source searches may take substantially longer than a normal chat response.
  - This is end-to-end response time, not time to first token.
  - Completion is polled every 250 ms. If the observed Stop element disappears, the helper searches for a replacement Stop element before starting the three-second absence window; the reported end timestamp is the beginning of that stable absence.
  - If multiple top-level windows match one application, close the extra windows before running the test.
