# Corporate auth boundary and admin smoke test cases

Status: Draft

Scope: Corporate-mode LocalApi authentication boundary, OIDC configuration consistency, token acquisition diagnostics, and admin identity contract.

Known open bug not changed by this draft:
- `viewer_user` authenticates, but `/auth/me` currently returns `roles: []` instead of `viewer`.

## AUTH-NEG-001

Title: Invalid bearer token is rejected by protected endpoint

Priority: High

Scope: Corporate auth boundary

Preconditions:
- LocalApi is running in Corporate mode.
- `/admin/connectors/definitions` is protected by Corporate authentication.

Test steps:
1. Send `GET /admin/connectors/definitions`.
2. Use header `Authorization: Bearer invalid-token`.

Expected results:
- Response status is `401`.
- The endpoint does not return protected connector definition data.

Automation candidate: Yes

Notes / data needs:
- No user credentials are required.

## AUTH-NEG-002

Title: Malformed Authorization header is rejected by protected endpoint

Priority: High

Scope: Corporate auth boundary

Preconditions:
- LocalApi is running in Corporate mode.
- `/admin/connectors/definitions` is protected by Corporate authentication.

Test steps:
1. Send `GET /admin/connectors/definitions`.
2. Use header `Authorization: Basic invalid-token`.

Expected results:
- Response status is `401`.
- The endpoint does not treat an unsupported authorization scheme as an authenticated request.

Automation candidate: Yes

Notes / data needs:
- No user credentials are required.

## AUTH-CONFIG-001

Title: Corporate auth config returns the expected OIDC client id

Priority: High

Scope: Corporate OIDC configuration

Preconditions:
- LocalApi is running in Corporate mode.
- `AUTH_CLIENT_ID` is configured in the test environment.

Test steps:
1. Send `GET /auth/config`.
2. Read `clientId` from the JSON response.
3. Compare `clientId` to `AUTH_CLIENT_ID`.

Expected results:
- Response status is `200`.
- `clientId` is non-empty.
- `clientId` equals `AUTH_CLIENT_ID`.

Automation candidate: Yes

Notes / data needs:
- This catches mismatches such as `launchai-desktop` vs `launchai-client`.

## AUTH-CONFIG-002

Title: Corporate auth authority is consistent with the configured token URL

Priority: Medium

Scope: Corporate OIDC configuration

Preconditions:
- LocalApi is running in Corporate mode.
- `AUTH_TOKEN_URL` is configured in the test environment.

Test steps:
1. Send `GET /auth/config`.
2. Read `authority` from the JSON response.
3. Compare `authority` with `AUTH_TOKEN_URL`.

Expected results:
- Response status is `200`.
- `authority` is non-empty.
- `AUTH_TOKEN_URL` starts with `authority` or otherwise points to the same realm path.

Automation candidate: Yes

Notes / data needs:
- This helps distinguish a test-environment token-source mismatch from a product RBAC defect.

## AUTH-DIAG-001

Title: Smoke users can authenticate through Keycloak password grant

Priority: High

Scope: Keycloak token acquisition diagnostics

Preconditions:
- `AUTH_TOKEN_URL`, `AUTH_CLIENT_ID`, `AUTH_ADMIN_USERNAME`, `AUTH_VIEWER_USERNAME`, and password variables are configured.

Test steps:
1. Request a token for `admin`.
2. Request a token for `viewer`.
3. Validate returned token metadata.

Expected results:
- Token acquisition succeeds for both roles.
- Each returned access token is non-empty.
- Each token expiry timestamp is in the future.
- Returned username metadata matches the env user used for that role.

Automation candidate: Yes

Notes / data needs:
- This test can pass while `/auth/me` role mapping for viewer is still broken.

## AUTH-ADMIN-001

Title: Admin `/auth/me` returns a stable identity shape

Priority: High

Scope: Corporate identity and JIT user mapping

Preconditions:
- Admin test user exists in Keycloak.
- Admin user has an effective role that maps to LocalApi `admin`.

Test steps:
1. Request an admin access token.
2. Send `GET /auth/me` with the admin bearer token.
3. Validate the identity response shape.

Expected results:
- Response status is `200`.
- `id` is non-empty.
- `principalId` is non-empty when returned by the API contract.
- `roles` is an array and includes `admin`.
- `groups` is an array when returned by the API contract.

Automation candidate: Yes

Notes / data needs:
- This is a stricter contract check than the basic admin role smoke test.

## AUTH-ADMIN-002

Title: Admin can run connector rescan

Priority: Medium

Scope: Admin-only operation positive path

Preconditions:
- Admin test user exists in Keycloak.
- Connector rescan is confirmed safe for the target smoke environment.

Test steps:
1. Request an admin access token.
2. Send `POST /admin/connectors/rescan` with the admin bearer token.

Expected results:
- Response status is one of the API-approved success statuses, expected `200`, `202`, or `204`.
- The operation is accepted for admin and not rejected by RBAC.

Automation candidate: Yes, after environment owner confirms that rescan is safe for smoke execution.

Notes / data needs:
- Do not add this to the default smoke suite until side effects and runtime cost are confirmed.
