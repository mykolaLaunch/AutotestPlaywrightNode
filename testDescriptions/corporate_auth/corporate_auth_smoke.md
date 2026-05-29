# Corporate auth smoke tests

This document describes the `Corporate auth smoke` test suite and its checks.

## Purpose

Validate the minimum Corporate-mode authentication and RBAC behavior required before expanding to the full role/endpoint matrix.

The suite verifies:
- LocalApi is running in `Corporate` mode.
- LocalApi exposes OIDC configuration.
- LocalApi OIDC configuration matches the test token configuration.
- test users can obtain JWT access tokens through Keycloak password grant.
- `/auth/me` returns the expected role for each smoke role.
- admin `/auth/me` returns a stable identity contract.
- protected endpoints reject missing tokens.
- protected endpoints reject invalid and malformed authorization headers.
- an admin token can access a protected read endpoint.
- a viewer token is blocked from an admin-only mutation endpoint.

## Where the tests live

- Spec: `tests/api/corporate-auth.spec.ts`
- Auth API repository: `src/api/repositories/AuthRepository.ts`
- Existing connectors repository: `src/api/repositories/AdminConnectorsRepository.ts`
- Token service: `src/testing/auth/AuthTokenProvider.ts`
- Auth validator: `src/testing/validators/AuthValidator.ts`
- Existing connectors validator: `src/testing/validators/AdminConnectorsValidator.ts`

## Environment requirements

Required environment variables:
- `API_BASE_URL`, example: `https://localhost:5199`
- `AUTH_TOKEN_URL`, example: `http://localhost:8080/realms/launchai/protocol/openid-connect/token`
- `AUTH_CLIENT_ID`, example: `launchai-client`
- `AUTH_SCOPE`, usually `openid`
- `AUTH_ADMIN_USERNAME`
- `AUTH_VIEWER_USERNAME`
- `AUTH_DEFAULT_PASSWORD`

Optional per-role password variables:
- `AUTH_ADMIN_PASSWORD`
- `AUTH_VIEWER_PASSWORD`
- Future expansion: `AUTH_MANAGER_PASSWORD`, `AUTH_USER_PASSWORD`

The smoke suite currently runs role-specific checks for:
- `admin`
- `viewer`

`manager` and `user` are supported by the token provider model, but are intentionally not required by this smoke suite until those users exist in Keycloak.

## Architecture pattern

The tests follow the repository-test-validator structure:
- repositories perform HTTP calls and response parsing;
- service classes handle reusable setup logic such as token acquisition;
- validators contain all assertions about response status and response shape;
- specs orchestrate the flow only and do not define helper functions.

`BaseApiRepository` supports reusable authentication headers through:
- `withBearerToken(token)`
- `withAuthorizationHeader(value)`
- `withApiKey(apiKey, headerName)`
- `withoutAuth()`

## Test: GET /auth/mode reports Corporate mode

Purpose:
- Verify that LocalApi is actually running in Corporate mode before any role-based checks are trusted.

Repository calls:
- `AuthRepository.getModeRaw()`
- `AuthRepository.parseModeResponse()`

Validation:
- HTTP status must be `200`.
- Response body must parse as JSON.
- `mode` must equal `Corporate`.

Fail conditions:
- LocalApi is unreachable.
- LocalApi is running in `Local` mode.
- `/auth/mode` does not return valid JSON.

Why this matters:
- If this test fails, RBAC expectations are not meaningful because Local mode bypasses JWT auth through `LocalAnonymous`.

## Test: GET /auth/config returns OIDC client configuration

Purpose:
- Verify that Corporate-mode OIDC configuration is available to clients.

Repository calls:
- `AuthRepository.getConfigRaw()`
- `AuthRepository.parseConfigResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `authority`.
- Response body must include a non-empty `clientId`.

Fail conditions:
- LocalApi is not in Corporate mode.
- Corporate auth is missing `Auth.Jwt.Authority` or `Auth.Jwt.Audience`.
- `/auth/config` does not return valid JSON.

Why this matters:
- Test automation and clients both depend on the same OIDC authority/client configuration being correct.

## Test: GET /auth/config clientId matches AUTH_CLIENT_ID

Purpose:
- Verify that LocalApi exposes the same OIDC client id that the test automation uses to obtain tokens.

Repository calls:
- `AuthRepository.getConfigRaw()`
- `AuthRepository.parseConfigResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `clientId`.
- `clientId` must equal `AUTH_CLIENT_ID`.

Fail conditions:
- LocalApi is configured with a different OIDC client than the test environment.
- The environment is still split between values such as `launchai-desktop` and `launchai-client`.
- `/auth/config` does not return valid JSON.

Why this matters:
- A client id mismatch can make token acquisition appear valid while LocalApi evaluates tokens against a different audience/client configuration.

## Test: GET /auth/config authority matches AUTH_TOKEN_URL realm

Purpose:
- Verify that LocalApi OIDC authority and the test automation token URL point to the same Keycloak realm.

Repository calls:
- `AuthRepository.getConfigRaw()`
- `AuthRepository.parseConfigResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `authority`.
- `AUTH_TOKEN_URL` must start with the returned `authority` plus the token endpoint path.

Fail conditions:
- LocalApi points to one Keycloak realm while tests obtain tokens from another realm.
- `AUTH_TOKEN_URL` is missing or inconsistent with `/auth/config`.
- `/auth/config` does not return valid JSON.

Why this matters:
- This distinguishes environment misconfiguration from real RBAC defects.

## Test: Smoke users can authenticate through Keycloak password grant

Purpose:
- Verify that smoke users can obtain access tokens before LocalApi role assertions are evaluated.

Token flow:
- `AuthTokenProvider.getToken('admin')`
- `AuthTokenProvider.getToken('viewer')`

Validation:
- Token acquisition must succeed for each smoke role.
- Returned token metadata must preserve the requested role.
- Username metadata must be non-empty.
- Access token must be non-empty.
- Token expiry must be in the future.

Fail conditions:
- Keycloak is unreachable.
- Required auth environment variables are missing.
- Smoke user credentials are invalid.
- Keycloak returns a response without `access_token`.

Why this matters:
- This separates Keycloak/login failures from LocalApi `/auth/me` role-mapping failures.

## Test: GET /auth/me returns current user for admin

Purpose:
- Verify that the admin test user can obtain a JWT and LocalApi resolves it to a user with the `admin` role.

Token flow:
- `AuthTokenProvider.getToken('admin')`
- Uses `AUTH_ADMIN_USERNAME`.
- Uses `AUTH_ADMIN_PASSWORD` when set, otherwise `AUTH_DEFAULT_PASSWORD`.

Repository calls:
- `AuthRepository.withBearerToken(adminToken)`
- `AuthRepository.getMeRaw()`
- `AuthRepository.parseMeResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `id`.
- Response body must include `admin` in `roles`.

Fail conditions:
- Keycloak password grant fails.
- JWT audience/client configuration is wrong.
- LocalApi JIT provisioning fails.
- Role mapping does not map the Keycloak role to `admin`.
- `/auth/me` returns a user without the `admin` role.

Why this matters:
- Admin is the baseline role required for later setup and admin-only endpoint checks.

## Test: GET /auth/me returns current user for viewer

Purpose:
- Verify that the viewer test user can obtain a JWT and LocalApi resolves it to a user with the `viewer` role.

Token flow:
- `AuthTokenProvider.getToken('viewer')`
- Uses `AUTH_VIEWER_USERNAME`.
- Uses `AUTH_VIEWER_PASSWORD` when set, otherwise `AUTH_DEFAULT_PASSWORD`.

Repository calls:
- `AuthRepository.withBearerToken(viewerToken)`
- `AuthRepository.getMeRaw()`
- `AuthRepository.parseMeResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `id`.
- Response body must include `viewer` in `roles`.

Fail conditions:
- Keycloak password grant fails.
- The Keycloak user does not have the `viewer` realm role.
- `Auth.Jwt.RoleMapping` does not map the Keycloak role to `viewer`.
- JIT/default-role behavior assigns the user only `user`.

Why this matters:
- Viewer is the first low-privilege role used to prove that protected mutations are denied.

Current known bug signal:
- If this test returns roles `[]` for username `viewer_user`, authentication succeeded but LocalApi did not resolve the effective `viewer` role.
- That result is tracked as a product/environment RBAC mapping bug candidate, not as a test expectation change.

## Test: GET /auth/me returns stable admin identity contract

Purpose:
- Verify that admin identity resolution returns the expected response shape, not only the expected role.

Token flow:
- `AuthTokenProvider.getToken('admin')`

Repository calls:
- `AuthRepository.withBearerToken(adminToken)`
- `AuthRepository.getMeRaw()`
- `AuthRepository.parseMeResponse()`

Validation:
- HTTP status must be `200`.
- Response body must include a non-empty `id`.
- Response body must include a non-empty `principalId`.
- Response body must include a `roles` array containing `admin`.
- Response body must include a `groups` array.

Fail conditions:
- Keycloak password grant fails.
- LocalApi JIT provisioning fails.
- Admin role mapping fails.
- `/auth/me` response shape changes unexpectedly.

Why this matters:
- It catches identity-contract regressions that a role-only assertion would miss.

## Test: Protected endpoint rejects missing token

Purpose:
- Verify that Corporate mode requires authentication for protected LocalApi endpoints.

Repository calls:
- `AdminConnectorsRepository.getDefinitionsRaw()` without auth headers.

Validation:
- HTTP status must be `401`.

Fail conditions:
- Endpoint returns `200`, which suggests Local mode or missing auth enforcement.
- Endpoint returns an unexpected non-auth status.

Why this matters:
- This is the basic auth boundary check for Corporate mode.

## Test: Protected endpoint rejects invalid bearer token

Purpose:
- Verify that Corporate mode rejects an invalid bearer token instead of accepting any `Authorization` header.

Repository calls:
- `AdminConnectorsRepository.withBearerToken('invalid-token')`
- `AdminConnectorsRepository.getDefinitionsRaw()`

Validation:
- HTTP status must be `401`.

Fail conditions:
- Endpoint returns `200`, which means invalid bearer credentials were accepted.
- Endpoint returns `403`, which would imply the request was treated as authenticated and then permission-denied.
- Endpoint returns an unexpected server/client status.

Why this matters:
- This proves the JWT validation boundary, not just the missing-token boundary.

## Test: Protected endpoint rejects malformed Authorization header

Purpose:
- Verify that Corporate mode rejects unsupported authorization schemes.

Repository calls:
- `AdminConnectorsRepository.withAuthorizationHeader('Basic invalid-token')`
- `AdminConnectorsRepository.getDefinitionsRaw()`

Validation:
- HTTP status must be `401`.

Fail conditions:
- Endpoint returns `200`, which means malformed credentials were accepted.
- Endpoint returns `403`, which would imply the request was treated as authenticated and then permission-denied.
- Endpoint returns an unexpected server/client status.

Why this matters:
- This catches auth middleware regressions where the presence of an auth header is confused with a valid bearer token.

## Test: Admin token can read connector definitions

Purpose:
- Verify that an authenticated admin can access a protected read endpoint.

Token flow:
- `AuthTokenProvider.getToken('admin')`

Repository calls:
- `AdminConnectorsRepository.withBearerToken(adminToken)`
- `AdminConnectorsRepository.getDefinitionsRaw()`
- `AdminConnectorsRepository.parseDefinitionsResponse()`

Validation:
- HTTP status must be `200`.
- Response body must be an array.
- Response body must contain at least one connector definition.
- Each connector definition must include connector identity and a display/name field.

Fail conditions:
- Admin token is invalid or lacks `connector:read`.
- Connector definitions endpoint is unavailable.
- Response contract is not an array or is empty.

Why this matters:
- It proves the positive path for authenticated protected API access.

## Test: Viewer token cannot run connector rescan

Purpose:
- Verify that a low-privilege `viewer` token cannot execute the admin-only connector rescan operation.

Token flow:
- `AuthTokenProvider.getToken('viewer')`

Repository calls:
- `AdminConnectorsRepository.withBearerToken(viewerToken)`
- `AdminConnectorsRepository.postRescanRaw()`

Validation:
- HTTP status must be `403`.

Fail conditions:
- Endpoint returns `200`, `202`, or `204`, which would mean viewer can execute an admin operation.
- Endpoint returns `401`, which means authentication failed before permission evaluation.
- Endpoint returns an unexpected server/client status.

Why this matters:
- This is the first negative RBAC permission check and confirms that authenticated users without `connector:admin` cannot rescan connector definitions.

## Expected execution command

Run only this suite:

```bash
npx playwright test tests/api/corporate-auth.spec.ts --reporter=line --output test-results-corporate-auth
```

If Playwright cannot spawn worker processes under sandboxed execution, run the same command with elevated execution permissions in the Codex environment.

Run only the new non-viewer-role-dependent checks:

```bash
npx playwright test tests/api/corporate-auth.spec.ts --grep "clientId|authority|password grant|stable admin identity|invalid bearer|malformed Authorization" --reporter=line --output test-results-corporate-auth-next
```

## Expected result when environment is fully configured

Expected:
- 13 passed

Known current bug result:
- Full suite can fail at `GET /auth/me returns current user for viewer` when `viewer_user` authenticates but `/auth/me` returns roles `[]`.
- The targeted non-viewer-role-dependent command above passed with `6 passed`.

That viewer failure indicates a LocalApi/RBAC mapping bug candidate or environment role-mapping issue, not a test-code failure.
