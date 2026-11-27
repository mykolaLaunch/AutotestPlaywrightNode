# SEP-19–SEP-22 API automation report

## Scope and environment

- Added SEP-19–SEP-22 to `tests/api/chat-feedback-revision.spec.ts` using the existing Corporate admin authentication, Playwright logger, and read-only PostgreSQL helper.
- Local Corporate API and PostgreSQL were used on 2026-09-25. No credentials or transcript text were captured in this report.
- The supplied SQL snapshot identified correction case 204 (session 284, message 816) and non-correction case 205 (session 284, message 818). The new tests treat these as a snapshot, not permanent fixture IDs.

## Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Isolated TypeScript compilation | Passed | `node_modules\.bin\tsc.cmd --noEmit --strict --esModuleInterop --skipLibCheck --target ES2022 --module commonjs --moduleResolution node tests\api\chat-feedback-revision.spec.ts` |
| Playwright discovery | Passed | `node_modules\.bin\playwright.cmd test tests/api/chat-feedback-revision.spec.ts --list --reporter=line` found six tests, including four new SEP-19–SEP-22 tests. |
| SEP-19 | Passed | API and SQL matched case 204, session 284, message 816, revision 0 and correction signal. Review tokens were present. The SystemAudit transcript route returned four messages and included message 816. |
| SEP-22 | Fixture prerequisite failed | Both cluster endpoints returned zero rows. The test correctly fails rather than treating empty lists as coverage. |
| SEP-20 | Not run | No isolated `TUNING_SEP20_CASE_ID` fixture is configured. The test will reject case 204/205 and session 284 before regeneration. |
| SEP-21 | Not run | No confirmed false-absence fixture is configured. The test requires a separate case, source query, source external ID, and exact absence phrase. |

## Fixture inputs for later runs

- SEP-20: set `TUNING_SEP20_CASE_ID` to an unresolved case in an isolated Corporate admin-owned session with a completed latest assistant answer and persisted answer log. Regenerate changes that session's evidence snapshot; the stale disposition must return 409 without a disposition event.
- SEP-21: set `TUNING_SEP21_CASE_ID`, `TUNING_SEP21_SOURCE_QUERY`, `TUNING_SEP21_SOURCE_EXTERNAL_ID`, and `TUNING_SEP21_ABSENCE_PHRASE` for an isolated false-absence case with a uniquely resolvable, older source record. The test checks the five-part identity of a confirming probe hit and verifies that dryRun changes neither the case nor its absence-probe ledger count.
- SEP-22: run clustering on the test environment so at least one open or stale cluster exists. A zero-unresolved cluster is needed to exercise the hidden-versus-includeResolved assertion directly.

## Risks and limits

- SEP-20 regenerates a saved answer and SEP-21 judges a session. Run them only against the explicitly configured isolated fixtures.
- The SEP-22 run did not validate ordering or hiding behavior because the environment had no clusters.
- Existing SEP-17/18 tests were not rerun in this change.
