# Corporate RBAC read-only expansion test cases

Status: Draft

Scope: Next-stage Corporate-mode RBAC coverage focused on non-destructive endpoint access checks.

Primary sources:
- `documentation/rbac_manual_test_plan.md`
- `context/corporate-auth-work-summary-2026-05-20.md`
- Current implemented smoke suite: `tests/api/corporate-auth.spec.ts`

Known blocker:
- Full role matrix automation depends on effective Keycloak/LocalApi role mapping for `manager`, `user`, and `viewer`.
- Current known bug candidate: `viewer_user` authenticates but `/auth/me` returns `roles: []`.

## RBAC-READY-001

Title: Corporate role readiness diagnostics

Priority: P0

Scope: Environment readiness

Preconditions:
- LocalApi is running in Corporate mode.
- `AUTH_TOKEN_URL`, `AUTH_CLIENT_ID`, and role user env variables are configured for available roles.

Test steps:
1. For each configured role user, request a token through Keycloak password grant.
2. Call `GET /auth/me` with the role token.
3. Record the returned `roles` array.
4. Compare the returned roles to the expected role for that user.

Expected results:
- Token acquisition succeeds for every configured role.
- `/auth/me` returns `200`.
- Effective roles include the expected role for each user.
- Missing role mappings are reported as environment/RBAC setup defects, not endpoint authorization failures.

Automation candidate: Yes

Notes / data needs:
- Start with `admin` and `viewer`.
- Add `manager` and `user` after the accounts are created/configured.
- This case should run before broader matrix tests to avoid false endpoint-level failures.

## RBAC-BOUNDARY-001

Title: Anonymous requests are rejected by read-only protected endpoint groups

Priority: P0

Scope: Corporate authentication boundary

Preconditions:
- LocalApi is running in Corporate mode.

Endpoints:
- `GET /admin/instances`
- `GET /admin/users`
- `GET /admin/groups`
- `GET /admin/audit`
- `GET /prompts`
- `GET /chat/sessions`

Test steps:
1. Send each request without an `Authorization` header.
2. Record HTTP status and a short response note.

Expected results:
- Each endpoint returns `401`.
- No protected resource data is returned.

Automation candidate: Yes

Notes / data needs:
- If an endpoint does not exist in the current build, record it as blocked or out of scope for that build rather than weakening auth expectations.

## RBAC-ADMIN-READ-001

Title: Admin can read core protected endpoint groups

Priority: P0

Scope: Admin positive read access

Preconditions:
- Admin test user can authenticate.
- `/auth/me` for admin returns `roles` containing `admin`.

Endpoints:
- `GET /admin/instances`
- `GET /admin/users`
- `GET /admin/groups`
- `GET /admin/audit`
- `GET /prompts`
- `GET /chat/sessions`

Test steps:
1. Request an admin access token.
2. Send each request with the admin bearer token.
3. Parse the response enough to confirm it is readable and has the expected high-level shape.

Expected results:
- Each endpoint returns `200`.
- List endpoints return an array or the documented collection wrapper.
- No endpoint rejects admin with `401` or `403`.

Automation candidate: Yes

Notes / data needs:
- Do not assert exact collection sizes unless the seed data is controlled.
- Keep response logging concise: status plus item count or top-level keys only.

## RBAC-FALLBACK-001

Title: Fallback authenticated-user endpoints reject anonymous requests

Priority: P0

Scope: Fallback authorization behavior

Preconditions:
- LocalApi is running in Corporate mode.
- Endpoint paths are available in the current build.

Endpoints:
- `GET /category-automations`
- `GET /settings/llm/providers`
- `GET /oauth/status/{state}`

Test steps:
1. Send each request without an `Authorization` header.
2. Record HTTP status.

Expected results:
- Each endpoint returns `401`.

Automation candidate: Yes

Notes / data needs:
- `GET /oauth/status/{state}` requires a deterministic state value. Use a known invalid state only if the auth layer is expected to run before state lookup.

## RBAC-FALLBACK-002

Title: Fallback authenticated-user endpoints allow valid authenticated users

Priority: P1

Scope: Fallback authorization behavior

Preconditions:
- At least one non-admin role is correctly mapped in `/auth/me`.
- Endpoint paths are available in the current build.

Endpoints:
- `GET /category-automations`
- `GET /settings/llm/providers`
- `GET /oauth/status/{state}`

Test steps:
1. Request a valid token for a low-privilege mapped role.
2. Send each request with that bearer token.
3. Record HTTP status and a short response note.

Expected results:
- Each endpoint returns `200`, unless the endpoint applies additional business validation after authentication.
- If business validation returns `404` or `400` for `oauth/status/{state}`, record whether authentication passed before rejecting the state.

Automation candidate: Yes, after role readiness is green

Notes / data needs:
- Do not use the currently failing `viewer_user` mapping as the only authenticated role until the role bug is fixed.

## RBAC-CONNECTOR-READ-001

Title: Connector read/admin endpoints enforce read-only RBAC boundaries

Priority: P1

Scope: Connector RBAC, non-destructive subset

Preconditions:
- Admin token is available.
- Manager/user/viewer tokens are available and roles are correctly mapped.
- At least one connector instance exists.

Endpoints:
- `GET /admin/instances`
- `GET /admin/instances/{id}/access`
- `GET /admin/connectors/definitions`

Test steps:
1. Select an existing connector instance id using admin `GET /admin/instances`.
2. Execute the listed endpoints under each configured role.
3. Record expected vs actual status per role.

Expected results:
- `admin`: `200` for all listed endpoints.
- `manager`: expected statuses should follow `rbac_api_role_matrix.md`.
- `user`: expected statuses should follow `rbac_api_role_matrix.md`.
- `viewer`: expected statuses should follow `rbac_api_role_matrix.md`.

Automation candidate: Yes, after role readiness is green

Notes / data needs:
- Keep delete/rescan mutations out of this read-only pack.
- This case may need matrix expectations encoded as data rather than hard-coded per test.

## RBAC-USERS-GROUPS-READ-001

Title: Users and groups read boundaries match the RBAC matrix

Priority: P1

Scope: Users/groups read access

Preconditions:
- Admin, manager, user, and viewer roles are correctly mapped.

Endpoints:
- `GET /admin/users`
- `GET /admin/groups`

Test steps:
1. Execute both endpoints under `admin`, `manager`, `user`, and `viewer`.
2. Record expected vs actual status per role.

Expected results:
- `admin`: `200`.
- `manager`: `200`.
- `user`: `403`.
- `viewer`: `403`.

Automation candidate: Yes, after role readiness is green

Notes / data needs:
- Mutating users/groups endpoints belong in a later destructive/mutation pack.

## RBAC-SCIM-BOUNDARY-001

Title: SCIM endpoints reject regular JWT-only access

Priority: P0

Scope: SCIM authentication boundary

Preconditions:
- LocalApi SCIM endpoints are enabled.
- At least one regular JWT token is available.

Endpoints:
- `GET /scim/v2/Users`
- `GET /scim/v2/Groups`

Test steps:
1. Send each request with a regular user/admin JWT bearer token.
2. Record HTTP status.

Expected results:
- Each endpoint returns `401` or `403`.
- Regular Corporate JWT role permissions do not grant SCIM API access.

Automation candidate: Yes

Notes / data needs:
- Valid SCIM bearer-token positive path should be a separate test case after token issuance/setup is available.

## RBAC-SCIM-BOUNDARY-002

Title: SCIM bearer token can access SCIM read endpoints

Priority: P1

Scope: SCIM authentication positive path

Preconditions:
- LocalApi SCIM endpoints are enabled.
- A valid SCIM bearer token is available, or admin can issue one through `POST /admin/scim-tokens`.

Endpoints:
- `GET /scim/v2/Users`
- `GET /scim/v2/Groups`

Test steps:
1. Send each request with the SCIM bearer token.
2. Record HTTP status and top-level response shape.

Expected results:
- Each endpoint returns `2xx`.
- Response shape follows SCIM list response expectations for the current implementation.

Automation candidate: Yes, after SCIM token setup is defined

Notes / data needs:
- Do not mix SCIM bearer tests with normal JWT RBAC role tests.

## Recommended automation order

1. Implement `RBAC-READY-001`.
2. Implement `RBAC-BOUNDARY-001`.
3. Implement `RBAC-ADMIN-READ-001`.
4. Implement `RBAC-FALLBACK-001`.
5. Wait for role readiness before implementing cross-role matrix checks.
6. Add connector/users/groups read matrix tests.
7. Add SCIM boundary tests separately.
