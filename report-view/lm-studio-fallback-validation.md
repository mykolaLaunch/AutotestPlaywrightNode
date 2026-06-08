# LM Studio fallback validation for chat answers

## Purpose

`tests/api/chat-cps-los-angeles-authenticated.spec.ts` uses two validation layers:

1. Fast deterministic rule-based checks from the test case:
   - `expectedFacts`
   - `minimumMatches`
   - `forbiddenPhrases`
2. Optional LM Studio fallback only when rule-based validation fails.

The fallback asks a locally running LM Studio model to judge whether the actual answer is still correct according to the known facts for that exact test case.

## Recommended approach

Do not rely on manually opening an LM Studio chat and attaching `testTable/cps-los-angeles-lm-studio-facts-summary.txt`.

That approach is not reproducible because the test runner cannot verify:

- which file was attached
- whether the chat context is still present
- whether the model mixed facts from another case
- whether another user or run changed the chat state

The automated test sends the model only the data needed for the current fallback decision:

- test case id and title
- question
- actual `/chat` answer
- `knownFacts` from `testCases/cps-los-angeles-chat-cases.json`
- original rule-based validation errors

This is easier to audit and works the same way on every run.

## LM Studio setup

1. Open LM Studio.
2. Load the model you want to use.
3. Open the local server section.
4. Start the OpenAI-compatible server.
5. Confirm the server base URL, usually:

```text
http://127.0.0.1:1234/v1
```

6. Copy the model id/name shown by LM Studio. Use it as `LM_STUDIO_MODEL`.

## Environment variables

Set these in `.env`:

```env
LM_STUDIO_ENABLED=true
LM_STUDIO_BASE_URL=http://127.0.0.1:1234/v1
LM_STUDIO_MODEL=local-model
LM_STUDIO_TIMEOUT_MS=60000
```

Use `LM_STUDIO_ENABLED=false` to disable fallback and use only rule-based validation.

## Endpoint smoke check

Use PowerShell to verify that LM Studio is reachable:

```powershell
$body = @{
  model = "local-model"
  messages = @(
    @{
      role = "user"
      content = "Return only this JSON: {`"verdict`":`"correct`",`"reason`":`"smoke test`"}"
    }
  )
  temperature = 0
  max_tokens = 80
} | ConvertTo-Json -Depth 5

Invoke-RestMethod `
  -Uri "http://127.0.0.1:1234/v1/chat/completions" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

If LM Studio is not reachable, the CPS test will not pass through fallback. It will fail on the original rule-based errors and log that LM Studio fallback was attempted but unavailable.

## Fallback verdict format

The model is instructed to return only JSON:

```json
{"verdict":"correct","reason":"short reason"}
```

Allowed verdicts:

- `correct`
- `incorrect`

The test parses this JSON strictly. If the model returns invalid JSON, the fallback is treated as unavailable and the test fails on the original rule-based errors.

## Test behavior

For each CPS Los Angeles case:

1. The test sends the question to `/chat`.
2. The test runs the rule-based validation.
3. If rule-based validation passes, LM Studio is not called.
4. If rule-based validation fails and `LM_STUDIO_ENABLED=false`, the test fails with the rule-based errors.
5. If rule-based validation fails and `LM_STUDIO_ENABLED=true`, the test calls LM Studio.
6. If LM Studio returns `correct`, the test passes and logs that fallback accepted the answer.
7. If LM Studio returns `incorrect`, the test fails with rule-based errors plus the LM Studio reason.
8. If LM Studio is unavailable, the test fails with the original rule-based errors and logs the fallback availability issue.

## Run commands

Run only the CPS Los Angeles chat spec:

```powershell
npx playwright test tests/api/chat-cps-los-angeles-authenticated.spec.ts
```

Run with fallback enabled for this shell session:

```powershell
$env:LM_STUDIO_ENABLED = "true"
$env:LM_STUDIO_BASE_URL = "http://127.0.0.1:1234/v1"
$env:LM_STUDIO_MODEL = "local-model"
$env:LM_STUDIO_TIMEOUT_MS = "60000"
npx playwright test tests/api/chat-cps-los-angeles-authenticated.spec.ts
```

Run with fallback disabled:

```powershell
$env:LM_STUDIO_ENABLED = "false"
npx playwright test tests/api/chat-cps-los-angeles-authenticated.spec.ts
```

## Allure and report visibility

The spec uses `test.step` so reports show clear phases:

- `Send chat request`
- `Parse chat response`
- `Rule-based answer validation`
- `LM Studio fallback validation`
- `Final verdict`

When fallback runs, the test attaches compact report artifacts:

- `lm-studio-<caseId>-input-summary`
- `lm-studio-<caseId>-verdict`
- `lm-studio-<caseId>-unavailable`, only when fallback cannot run
- `<caseId>-validation-errors`, only when the test fails

Console logs are also captured by `tests/testLogger.ts` and attached to the Playwright/Allure result.

Generate and open Allure:

```powershell
allure generate allure-results -o allure-report --clean
allure open allure-report
```

If `allure` is not installed globally:

```powershell
npx allure-commandline generate allure-results -o allure-report --clean
npx allure-commandline open allure-report
```

## Performance notes

LM Studio is called only after a rule-based failure. Passing cases do not pay the local model cost.

Expected overhead depends on the model and hardware:

- one failed case: usually a few seconds, but can be 10+ seconds on slower models
- many failed cases: can add minutes

Keep `knownFacts` focused per case and keep `LM_STUDIO_TIMEOUT_MS` bounded.
