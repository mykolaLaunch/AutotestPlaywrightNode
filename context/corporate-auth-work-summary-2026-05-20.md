# Corporate Auth Automation Summary - 2026-05-20

## Scope

Started automation work for the new Corporate mode / RBAC functionality in the Playwright QA project.

Primary source documents reviewed:
- `rbac_api_role_matrix.md`
- `authorization_instruction.md`
- `auth-quickstart.md`
- `E:\LaunchAi\Project_AI\docs\handoff\mykola-corporate-setup.md`
- Corporate auth implementation in `E:\LaunchAi\Project_AI`

## Decision

Chosen path: automate Corporate auth/RBAC as much as possible without manual Keycloak login steps.

Reason:
- RBAC testing is role/endpoint matrix-based.
- Manual login per role would be slow, hard to repeat, and unsuitable for CI.
- Password grant with test users is the pragmatic automation path for local/dev Keycloak.

## Environment Added By User

Current `.env` values added by the user:

```env
API_BASE_URL=https://localhost:5199
AUTH_MODE=corporate
AUTH_TOKEN_URL=http://localhost:8080/realms/launchai/protocol/openid-connect/token
AUTH_CLIENT_ID=launchai-client
AUTH_SCOPE=openid
AUTH_ADMIN_USERNAME=mykolahaidenok
AUTH_MANAGER_USERNAME=admin2
AUTH_USER_USERNAME=admin
AUTH_VIEWER_USERNAME=viewer
AUTH_DEFAULT_PASSWORD=admin
```

Current available users:
- `admin`
- `viewer`

`manager` and `user` will be created/configured later.

## Implemented In Test Project

Added Corporate auth foundation using the repository-test-validator structure.

New/updated files:
- `src/api/models/auth.ts`
- `src/api/repositories/AuthRepository.ts`
- `src/api/repositories/BaseApiRepository.ts`
- `src/testing/auth/AuthTokenProvider.ts`
- `src/testing/validators/AuthValidator.ts`
- `tests/api/corporate-auth.spec.ts`
- `testDescriptions/corporate_auth/corporate_auth_smoke.md`

Architecture:
- Repositories perform HTTP calls and parsing.
- `AuthTokenProvider` handles token acquisition and caching.
- Validators contain expected status/body assertions.
- Specs only orchestrate the flow; no helper functions inside spec files.

## Implemented Test Coverage

Suite: `tests/api/corporate-auth.spec.ts`

Smoke tests added:
- `GET /auth/mode reports Corporate mode`
- `GET /auth/config returns OIDC client configuration`
- `GET /auth/me returns current user for admin`
- `GET /auth/me returns current user for viewer`
- `Protected endpoint rejects missing token`
- `Admin token can read connector definitions`
- `Viewer token cannot run connector rescan`

## Validation Results

TypeScript:
- Full `npm run typecheck` currently fails due to pre-existing unrelated errors in older files:
  - `src/testing/repositories/ChatLogRepository.ts`
  - `src/testing/validators/GeneralKnowledgeValidator.ts`
  - `tests/api/gmail_tests.spec.ts`
- Targeted compile check for new/changed Corporate auth files passed.

Playwright:
- Initial run hit sandbox/permission issues on old Playwright artifacts.
- Re-run with separate output and elevated execution succeeded in running the suite.
- Result: `6 passed`, `1 failed`.

Failure:
- `GET /auth/me returns current user for viewer`
- Actual `/auth/me` roles for username `viewer`: `[user]`
- Expected role: `viewer`

Interpretation:
- Test code is functioning.
- Environment/RBAC setup is incomplete for viewer.
- Likely causes:
  - Keycloak user `viewer` does not have realm role `viewer`.
  - LocalApi `Auth.Jwt.RoleMapping` does not map `viewer`.
  - JIT/default role assigned `user`.

## Current Git Notes

Created files were added to git index as required by repository instructions.

Important:
- There was already a staged file not created in this work:
  - `documentation/corporate_mode_test_suumary.md`
- That file was not modified.
- The working tree had many pre-existing untracked files; they were not touched.

## Stopping Point

Corporate auth smoke foundation is implemented and documented.

The immediate blocker for a fully green smoke run is environment configuration for the `viewer` role.

## Recommended Next Steps

1. Fix Keycloak/LocalApi role setup for `viewer`.
   - Ensure Keycloak user `viewer` has realm role `viewer`.
   - Ensure LocalApi `Auth.Jwt.RoleMapping` includes `viewer -> viewer` or uses passthrough mapping.
   - Re-login/re-fetch token and verify `/auth/me` returns `roles: ["viewer"]`.

2. Re-run:

```bash
npx playwright test tests/api/corporate-auth.spec.ts --reporter=line --output test-results-corporate-auth
```

Expected after role setup:
- `7 passed`

3. Add `manager` and `user` test accounts in Keycloak.

4. Extend smoke suite to include:
   - `manager`
   - `user`
   - role-specific positive/negative checks.

5. Start draft test case document for RBAC matrix before implementing broader coverage.

Suggested path:
- `qa/test-cases/corporate-rbac.md`

6. After test cases are reviewed, expand automated coverage by endpoint group:
   - Auth
   - Chat
   - Connectors
   - Users/Groups
   - Audit/API keys/SCIM tokens
   - SCIM bearer flow separately

## Useful Commands

Targeted compile check used for new files:

```bash
npx tsc --noEmit --target ES2022 --module commonjs --moduleResolution node --strict --esModuleInterop --skipLibCheck --types node,@playwright/test src/api/models/auth.ts src/api/repositories/BaseApiRepository.ts src/api/repositories/AuthRepository.ts src/api/repositories/AdminConnectorsRepository.ts src/testing/auth/AuthTokenProvider.ts src/testing/validators/AuthValidator.ts src/testing/validators/AdminConnectorsValidator.ts src/testing/validators/ValidationResult.ts src/testing/utils/envLoader.ts tests/api/corporate-auth.spec.ts
```

Corporate smoke run:

```bash
npx playwright test tests/api/corporate-auth.spec.ts --reporter=line --output test-results-corporate-auth
```
