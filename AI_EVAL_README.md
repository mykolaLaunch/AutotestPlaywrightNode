# AI Answer Evaluation

This repo has two distinct workflows:

1) Evaluation (checks correctness)
- Tests (Playwright): `src/testing/validators/AnswerEvaluationValidator.ts`
- Optional re-evaluation of logs: `scripts/evaluate-chat-logs.js`

2) Reporting (no evaluation)
- HTML report generator: `scripts/generate-chat-report.js`

Evaluation behavior
- Expectations run first (`mustContain` / `mustMatch` / `mustNotContain`).
- If expectations pass, LLM is NOT called.
- If expectations fail, LLM is called ONLY when `EVAL_LLM_URL`, `EVAL_LLM_API_KEY`, `EVAL_LLM_MODEL` are set.

Config (single source of truth)
Recommended env vars (shared for tests and log re-evaluation):
- `EVAL_LLM_URL=https://api.openai.com/v1/chat/completions`
- `EVAL_LLM_API_KEY=<OpenAI API key>`
- `EVAL_LLM_MODEL=<OpenAI model>`

Notes
- Requests are sent to `api.openai.com` using Chat Completions at `https://api.openai.com/v1/chat/completions`.
- Auth uses `Authorization: Bearer <EVAL_LLM_API_KEY>`.
- Tests auto-load `.env` (minimal loader) when running from IDE.
- If expectations fail and the LLM is not configured, the test/report fails with the expectations reason.
- Collector logs store evaluation outcome (`evaluationPassed`, `evaluationReason`) and optional `failureReason` for assertion failures.
- HTML reports aggregate multiple log files per spec and show pass/fail status, reasons, and expectations per case.

Examples (PowerShell)
Run general knowledge tests with LLM fallback

$env:EVAL_LLM_URL="https://api.openai.com/v1/chat/completions"
$env:EVAL_LLM_API_KEY="..."
$env:EVAL_LLM_MODEL="..."

npx playwright test tests/api/chat-general-knowledge.spec.ts

Run memory facts tests with LLM fallback

$env:EVAL_LLM_URL="https://api.openai.com/v1/chat/completions"
$env:EVAL_LLM_API_KEY="..."
$env:EVAL_LLM_MODEL="..."

npx playwright test tests/api/chat-memory-facts.spec.ts

Generate reports for all logs (no evaluation, deletes processed logs)

node scripts/generate-chat-report.js --logs test-results/chat-logs
# or
npm run report:chat

Re-evaluate logs against specs (optional)

node scripts/evaluate-chat-logs.js --logs test-results/chat-logs --mode rule

Log format and paths
- Collector logs: `test-results/chat-logs/YYYY-MM-DD/<specId>/<run-id>.json`
- Format: JSON array (the report script accepts both JSON arrays and JSONL).
- Report output: `test-results/reports/YYYY-MM-DD/<specId>/report.html`
- Daily index: `test-results/reports/YYYY-MM-DD/index.html`
- The report script deletes processed logs after successful report generation (use `--delete false` to keep them).
