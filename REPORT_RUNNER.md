# Chat Logs Report Runner

This repo writes collector logs to:
- `test-results/chat-logs/YYYY-MM-DD/<specId>/<run-id>.json`

The report script can process a directory and will generate reports per spec, then delete processed logs.

Prerequisites
- Set OpenAI config (only needed if you want LLM fallback evaluation):

```
$env:EVAL_LLM_URL="https://api.openai.com/v1/chat/completions"
$env:EVAL_LLM_API_KEY="..."
$env:EVAL_LLM_MODEL="..."
```

Enable collector logging in tests (if not already set in `.env`):

```
$env:CHAT_TEST_LOG_MODE="collector"
```

Run tests (example):

```
npx playwright test tests/api/chat-general-knowledge.spec.ts
```

Generate reports for all logs (auto-detect spec, delete processed logs):

```
node scripts/generate-chat-report.js --logs test-results/chat-logs
```

Generate a daily index of all spec reports:
- The script writes `test-results/reports/YYYY-MM-DD/index.html`.

Notes
- This script does not evaluate correctness; it only formats existing logs.
- Processed log files are deleted after report generation (use `--delete false` to keep them).
- Reports are written to `test-results/reports/YYYY-MM-DD/<specId>/report.html`.
