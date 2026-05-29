# RBAC Manual Test Plan (based on `rbac_api_role_matrix.md`)

## 1. Goal and Scope
- Verify that actual access behavior of `LocalApi` endpoints matches the RBAC matrix.
- Validate critical exceptions and known gaps documented in `rbac_api_role_matrix.md`.

In scope:
- Role/permission-based access for `LocalApi` endpoints.
- Fallback authorization behavior (`RequireAuthenticatedUser`).
- SCIM authentication model (`ScimBearer`) as a separate path.

Out of scope:
- Business payload validation unrelated to authorization.
- Performance/load testing.

## 2. Preconditions
- Application runs in `Corporate` mode.
- Test identities are available:
  - `admin`
  - `manager`
  - `user`
  - `viewer`
  - `service_account`
- Valid JWT token for each identity.
- Valid SCIM token (issued via `/admin/scim-tokens`).
- Seeded test data:
  - At least one connector instance.
  - At least one chat session.
  - At least one prompt.
  - At least one memory record.

## 3. Test Data and Tools
- Use a repeatable API client setup (Postman collection or curl scripts).
- Record for each request:
  - Caller role
  - Endpoint + method
  - HTTP status
  - Short response note (especially for `401`/`403`).

## 4. Execution Strategy
- For each test case, execute the same request under all roles where applicable.
- Priorities:
  - P0: security-critical authorization boundaries.
  - P1: core business access patterns.
  - P2: edge/consistency checks.

## 5. Test Cases

### TC-RBAC-001 (P0) Anonymous access for auth bootstrap endpoints
- Endpoints:
  - `GET /auth/mode`
  - `GET /auth/config`
- Steps:
  1. Call both endpoints without `Authorization` header.
- Expected:
  - Both return `200`.

### TC-RBAC-002 (P0) Fallback auth on endpoints without explicit policy
- Endpoints:
  - `GET /category-automations`
  - `GET /settings/llm/providers`
  - `GET /oauth/status/{state}`
- Steps:
  1. Call without token.
  2. Call with valid `viewer` token.
- Expected:
  - Without token: `401`.
  - With valid token: `200`.

### TC-RBAC-003 (P0) Chat read/write enforcement
- Endpoints:
  - `GET /chat/sessions` (`ChatRead`)
  - `POST /chat` (`ChatWrite`)
- Steps:
  1. Execute both calls under `admin`, `manager`, `user`, `viewer`, `service_account`.
- Expected:
  - `admin/manager/user`: read `200`, write `200`.
  - `viewer`: read `200`, write `403`.
  - `service_account` (default seed): `403`.

### TC-RBAC-004 (P0) Chat delete uses `ChatWrite` (not `ChatDelete`)
- Endpoint:
  - `DELETE /chat/sessions/{id}`
- Steps:
  1. Try delete with `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin/manager/user`: `2xx`.
  - `viewer`: `403`.
- Note:
  - Confirms documented gap: delete is guarded by write policy.

### TC-RBAC-005 (P1) Memory read/write/delete behavior
- Endpoints:
  - `GET /api/memory`
  - `POST /api/memory`
  - `DELETE /api/memory/{memoryId}`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin/manager/user`: `GET 200`, write/delete `2xx`.
  - `viewer`: `GET 200`, write/delete `403`.

### TC-RBAC-006 (P0) Connector delete is allowed by `ConnectorWrite`
- Endpoint:
  - `DELETE /admin/instances/{id}`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin`: `2xx`.
  - `manager`: `2xx`.
  - `user/viewer`: `403`.
- Note:
  - Confirms gap: `connector:delete` is not required for delete endpoint.

### TC-RBAC-007 (P1) Connector admin-only endpoints
- Endpoints:
  - `POST /admin/connectors/rescan`
  - `GET /admin/instances/{id}/access`
- Steps:
  1. Execute under all roles.
- Expected:
  - `admin`: `2xx`.
  - others: `403`.

### TC-RBAC-008 (P1) OAuth start vs callback auth model
- Endpoints:
  - `POST /oauth/{provider}/start`
  - `GET /oauth/callback/{provider}`
- Steps:
  1. Call `start` with `admin`, `manager`, `user`, `viewer`.
  2. Call `callback` without token.
- Expected:
  - `start`: `admin/manager` = `2xx`, `user/viewer` = `403`.
  - `callback`: anonymous access allowed (`200`/`302` depending on flow).

### TC-RBAC-009 (P1) Prompt CRUD and delete via `PromptWrite`
- Endpoints:
  - `GET /prompts`
  - `POST /prompts`
  - `DELETE /prompts/{id}`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin/manager/user`: read/write/delete `2xx`.
  - `viewer`: read `200`, write/delete `403`.
- Note:
  - Confirms gap: `prompt:delete` policy is not enforced directly.

### TC-RBAC-010 (P0) Users administration boundaries
- Endpoints:
  - `GET /admin/users`
  - `POST /admin/users/{id}/deactivate`
  - `DELETE /admin/users/{id}`
  - `GET /admin/users/{id}/deprovision-status`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin`: all `2xx`.
  - `manager`: read endpoints `200`, mutate/delete `403`.
  - `user/viewer`: `403`.

### TC-RBAC-011 (P0) Groups endpoints and ineffective `group:write`
- Endpoints:
  - `GET /admin/groups`
  - `POST /admin/groups`
  - `PUT /admin/groups/{groupId}`
  - `DELETE /admin/groups/{groupId}`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin`: all `2xx`.
  - `manager`: only `GET` allowed (`200`), mutations `403`.
  - `user/viewer`: `403`.
- Note:
  - Confirms that granted `group:write` is not used by controllers.

### TC-RBAC-012 (P0) Audit/API keys/SCIM token issuance boundaries
- Endpoints:
  - `GET /admin/audit`
  - `POST /admin/api-keys`
  - `POST /admin/scim-tokens`
- Steps:
  1. Execute under `admin`, `manager`, `user`, `viewer`.
- Expected:
  - `admin`: all `2xx`.
  - `manager`: audit `200`, api-keys/scim-token issuance `403`.
  - `user/viewer`: `403`.

### TC-RBAC-013 (P0) SCIM is outside role RBAC (ScimBearer only)
- Endpoints:
  - `GET /scim/v2/Users`
  - `POST /scim/v2/Users`
  - `GET /scim/v2/Groups`
  - `POST /scim/v2/Groups`
- Steps:
  1. Call with regular JWT only (no SCIM token).
  2. Call with valid SCIM bearer token.
- Expected:
  - JWT only: `401` or `403`.
  - SCIM token: `2xx`.

### TC-RBAC-014 (P0) `service_account` role has no seeded permissions
- Endpoints:
  - `GET /chat/sessions`
  - `GET /prompts`
  - `GET /admin/instances`
- Steps:
  1. Execute with `service_account` identity in default seeded state.
- Expected:
  - `403` for all listed endpoints (unless deployment added custom role_permission grants).

### TC-RBAC-015 (P1) Additive roles (union of permissions)
- Steps:
  1. Assign combined roles (example: `viewer + manager`) to one test user.
  2. Execute representative read/write/admin calls.
- Expected:
  - Effective permissions are union of role grants.
  - No implicit deny from role composition itself.

## 6. Acceptance Criteria
- All observed statuses match matrix expectations.
- Any mismatch is logged with:
  - endpoint/method
  - role
  - expected status
  - actual status
  - response excerpt.
- Known gaps are explicitly validated and documented:
  - delete-through-write behavior
  - unused granular policies (`*Delete`, `*Share`, `group:write`)
  - SCIM not governed by role permissions
  - inert `service_account` by default.

## 7. Suggested Test Report Template
- Build/commit under test:
- Environment:
- Date/time:
- Tester:
- Summary:
  - Passed:
  - Failed:
  - Blocked:
- Detailed results table:
  - Test Case ID
  - Role
  - Endpoint
  - Expected
  - Actual
  - Evidence (response snippet / screenshot link)
- Defects / deviations:
- Final RBAC verdict:
