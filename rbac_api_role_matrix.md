# RBAC API Role Matrix

Generated from a review of the codebase on the `feature/corporate-rbac` branch.
Sources:
- `src/Platform/Auth/AuthServiceExtensions.cs` (policy → permission mapping)
- `src/Platform/Postgres/Migrations/20260509161026_CorporateRbac.cs` (role and role→permission seed)
- `src/Api/LocalApi/Controllers/*.cs` (endpoint `[Authorize(Policy = …)]` attributes)

This document is current as of the branch state observed during review and only covers `LocalApi` HTTP endpoints. SCIM endpoints use a separate `ScimBearer` scheme (not role-based).

---

## 1. Authorization model

1. Identity is established by the `DualMode` scheme:
   - `Local` mode → `LocalAnonymousHandler` (no roles enforced; everything passes the auth check).
   - `Corporate` mode → either `ApiKey` (when the configured header is present) or `JwtBearer` (otherwise).
2. On JWT validation, role values are extracted from the configured claim path, optionally remapped via `Jwt:RoleMapping`, and the resolver expands the role list into `permission` claims via the `auth.role_permission` table.
3. ASP.NET Core authorization policies (`ChatRead`, `ConnectorWrite`, …) each require a single `permission` claim.
4. The default authorization policy is `RequireAuthenticatedUser`, so any endpoint without a more specific `[Authorize(Policy = …)]` still requires a valid identity (unless it has `[AllowAnonymous]`).

Roles are **additive**: a user with multiple roles gets the union of all their role permissions.

---

## 2. Roles defined in seed

Seeded in the `CorporateRbac` migration:

| Role id           | Display name     | Notes                                                       |
|-------------------|------------------|-------------------------------------------------------------|
| `admin`           | Admin            | All 28 permissions; assigned to the `system` background user. |
| `manager`         | Manager          | Operational + audit + limited user/group management.          |
| `user`            | User             | Self-service end-user permissions.                            |
| `viewer`          | Viewer           | Read-only.                                                    |
| `service_account` | ServiceAccount   | **No permissions seeded** — only useful when explicit `role_permission` rows are added per deployment. |

---

## 3. Permission → policy map

Every policy maps 1:1 to a permission of the form `area:action`:

| Policy              | Permission          |
|---------------------|---------------------|
| `ChatRead`          | `chat:read`         |
| `ChatWrite`         | `chat:write`        |
| `ChatDelete`        | `chat:delete`       |
| `ChatShare`         | `chat:share`        |
| `MemoryRead`        | `memory:read`       |
| `MemoryWrite`       | `memory:write`      |
| `MemoryDelete`      | `memory:delete`     |
| `ConnectorRead`     | `connector:read`    |
| `ConnectorWrite`    | `connector:write`   |
| `ConnectorDelete`   | `connector:delete`  |
| `ConnectorAdmin`    | `connector:admin`   |
| `IngestionTrigger`  | `ingestion:trigger` |
| `IngestionView`     | `ingestion:view`    |
| `PromptRead`        | `prompt:read`       |
| `PromptWrite`       | `prompt:write`      |
| `PromptDelete`      | `prompt:delete`     |
| `PromptShare`       | `prompt:share`      |
| `RetrievalQuery`    | `retrieval:query`   |
| `RetrievalAdmin`    | `retrieval:admin`   |
| `UserRead`          | `user:read`         |
| `UserWrite`         | `user:write`        |
| `UserDelete`        | `user:delete`       |
| `GroupRead`         | `group:read`        |
| `GroupWrite`        | `group:write`       |
| `GroupAdmin`        | `group:admin`       |
| `SystemConfigure`   | `system:configure`  |
| `SystemAudit`       | `system:audit`      |
| `SystemApiKeys`     | `system:api-keys`   |

---

## 4. Role → permission grants

`✓` = granted in seed. Empty = not granted.

| Permission           | admin | manager | user | viewer | service_account |
|----------------------|:-----:|:-------:|:----:|:------:|:---------------:|
| `chat:read`          |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `chat:write`         |  ✓   |   ✓    |  ✓  |        |                 |
| `chat:delete`        |  ✓   |   ✓    |  ✓  |        |                 |
| `chat:share`         |  ✓   |   ✓    |      |        |                 |
| `memory:read`        |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `memory:write`       |  ✓   |   ✓    |  ✓  |        |                 |
| `memory:delete`      |  ✓   |   ✓    |  ✓  |        |                 |
| `connector:read`     |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `connector:write`    |  ✓   |   ✓    |      |        |                 |
| `connector:delete`   |  ✓   |         |      |        |                 |
| `connector:admin`    |  ✓   |         |      |        |                 |
| `ingestion:trigger`  |  ✓   |   ✓    |      |        |                 |
| `ingestion:view`     |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `prompt:read`        |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `prompt:write`       |  ✓   |   ✓    |  ✓  |        |                 |
| `prompt:delete`      |  ✓   |   ✓    |  ✓  |        |                 |
| `prompt:share`       |  ✓   |   ✓    |      |        |                 |
| `retrieval:query`    |  ✓   |   ✓    |  ✓  |   ✓   |                 |
| `retrieval:admin`    |  ✓   |   ✓    |      |        |                 |
| `user:read`          |  ✓   |   ✓    |      |        |                 |
| `user:write`         |  ✓   |         |      |        |                 |
| `user:delete`        |  ✓   |         |      |        |                 |
| `group:read`         |  ✓   |   ✓    |      |        |                 |
| `group:write`        |  ✓   |   ✓    |      |        |                 |
| `group:admin`        |  ✓   |         |      |        |                 |
| `system:configure`   |  ✓   |         |      |        |                 |
| `system:audit`       |  ✓   |   ✓    |      |        |                 |
| `system:api-keys`    |  ✓   |         |      |        |                 |

---

## 5. Endpoint → role matrix

Legend: `A` admin · `M` manager · `U` user · `V` viewer · `Auth` any authenticated identity · `Anon` open to anyone.
Service-account role has no seeded permissions, so it is omitted (treat it as "explicitly granted permissions only").

### Auth (`/auth`) — `AuthController`

| Method | Route                              | Required policy / access     | Roles                |
|--------|------------------------------------|------------------------------|----------------------|
| GET    | `/auth/mode`                       | `[AllowAnonymous]`           | Anon                 |
| GET    | `/auth/config`                     | `[AllowAnonymous]`           | Anon                 |
| GET    | `/auth/me`                         | `[Authorize]` (any auth)     | Auth (A,M,U,V,…)     |
| POST   | `/auth/logout`                     | `[Authorize]` (any auth)     | Auth                 |
| POST   | `/auth/revoke-all/{userId}`        | `UserWrite` (`user:write`)   | A                    |

### Chat (`/chat`, `/chat/sessions`, `/chat/attachments`) — `ChatController`, `ChatSessionsController`, `ChatAttachmentsController`

| Method | Route                                            | Policy            | Roles        |
|--------|--------------------------------------------------|-------------------|--------------|
| POST   | `/chat`                                          | `ChatWrite`       | A, M, U      |
| POST   | `/chat/stream`                                   | `ChatWrite`       | A, M, U      |
| GET    | `/chat/messages/{messageId}/answer-log`          | `ChatRead`        | A, M, U, V   |
| POST   | `/chat/sessions`                                 | `ChatWrite`       | A, M, U      |
| GET    | `/chat/sessions`                                 | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/sessions/archived`                        | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/sessions/search`                          | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/sessions/by-context`                      | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/sessions/{sessionId}`                     | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/sessions/{sessionId}/messages`            | `ChatRead`        | A, M, U, V   |
| PATCH  | `/chat/sessions/{sessionId}`                     | `ChatWrite`       | A, M, U      |
| DELETE | `/chat/sessions/{sessionId}`                     | `ChatWrite`       | A, M, U      |
| POST   | `/chat/attachments`                              | `ChatWrite`       | A, M, U      |
| GET    | `/chat/attachments/{id}`                         | `ChatRead`        | A, M, U, V   |
| GET    | `/chat/attachments/{id}/metadata`                | `ChatRead`        | A, M, U, V   |
| DELETE | `/chat/attachments/{id}`                         | `ChatWrite`       | A, M, U      |

> The `ChatShare` and `ChatDelete` policies exist but are not currently enforced on any controller endpoint — session delete uses `ChatWrite`.

### Memory (`/api/memory`, `/user/facts`) — `MemoryController`, `UserFactsController`

| Method | Route                       | Policy        | Roles        |
|--------|-----------------------------|---------------|--------------|
| GET    | `/api/memory`               | `MemoryRead`  | A, M, U, V   |
| GET    | `/api/memory/{memoryId}`    | `MemoryRead`  | A, M, U, V   |
| POST   | `/api/memory`               | `MemoryWrite` | A, M, U      |
| PUT    | `/api/memory/{memoryId}`    | `MemoryWrite` | A, M, U      |
| DELETE | `/api/memory/{memoryId}`    | `MemoryWrite` | A, M, U      |
| DELETE | `/api/memory`               | `MemoryWrite` | A, M, U      |
| GET    | `/user/facts`               | `MemoryRead`  | A, M, U, V   |
| POST   | `/user/facts`               | `MemoryWrite` | A, M, U      |
| PUT    | `/user/facts/{id}`          | `MemoryWrite` | A, M, U      |
| DELETE | `/user/facts/{id}`          | `MemoryWrite` | A, M, U      |
| DELETE | `/user/facts`               | `MemoryWrite` | A, M, U      |

> `MemoryDelete` policy exists but is not used; delete operations rely on `MemoryWrite`.

### Connectors (`/admin/connectors`, `/admin/instances`, `/oauth`) — `ConnectorsAdminController`, `ConnectorInstancesController`, `OAuthController`

| Method | Route                                              | Policy             | Roles        |
|--------|----------------------------------------------------|--------------------|--------------|
| POST   | `/admin/connectors/rescan`                         | `ConnectorAdmin`   | A            |
| GET    | `/admin/connectors/definitions`                    | `ConnectorRead`    | A, M, U, V   |
| GET    | `/admin/instances`                                 | `ConnectorRead`    | A, M, U, V   |
| GET    | `/admin/instances/{id}`                            | `ConnectorRead`    | A, M, U, V   |
| POST   | `/admin/instances`                                 | `ConnectorWrite`   | A, M         |
| PUT    | `/admin/instances/{id}`                            | `ConnectorWrite`   | A, M         |
| POST   | `/admin/instances/{id}/enable`                     | `ConnectorWrite`   | A, M         |
| POST   | `/admin/instances/{id}/disable`                    | `ConnectorWrite`   | A, M         |
| DELETE | `/admin/instances/{id}`                            | `ConnectorWrite`   | A, M         |
| POST   | `/admin/instances/{id}/call/{methodName}`          | `ConnectorWrite`   | A, M         |
| POST   | `/oauth/{provider}/start`                          | `ConnectorWrite`   | A, M         |
| GET    | `/oauth/status/{state}`                            | (default `RequireAuthenticatedUser`) | Auth |
| GET    | `/oauth/callback/{provider}`                       | `[AllowAnonymous]` | Anon         |

> Note: `ConnectorDelete` policy exists but is not enforced — instance delete uses `ConnectorWrite`. This means `manager` can delete connectors even though they lack `connector:delete`.

### Access control (`/admin`) — `AccessControlController` — class-level `ConnectorAdmin`

All endpoints require `ConnectorAdmin` (`connector:admin`) ⇒ **A only**.

| Method | Route                                          |
|--------|------------------------------------------------|
| GET    | `/admin/instances/{id}/access`                 |
| PUT    | `/admin/instances/{id}/access`                 |
| GET    | `/admin/scopes/{id}/access`                    |
| PUT    | `/admin/scopes/{id}/access`                    |
| GET    | `/admin/users/{id}/access-explain`             |
| GET    | `/admin/instances/{id}/scopes`                 |

### Prompts (`/prompts`, `/prompt-categories`, `/category-automations`, `/settings/system-prompt`)

| Method | Route                                  | Policy        | Roles                  |
|--------|----------------------------------------|---------------|------------------------|
| GET    | `/prompts`                             | `PromptRead`  | A, M, U, V             |
| GET    | `/prompts/{id}`                        | `PromptRead`  | A, M, U, V             |
| POST   | `/prompts`                             | `PromptWrite` | A, M, U                |
| PUT    | `/prompts/{id}`                        | `PromptWrite` | A, M, U                |
| DELETE | `/prompts/{id}`                        | `PromptWrite` | A, M, U                |
| GET    | `/prompt-categories`                   | `PromptRead`  | A, M, U, V             |
| GET    | `/prompt-categories/{id}`              | `PromptRead`  | A, M, U, V             |
| POST   | `/prompt-categories`                   | `PromptWrite` | A, M, U                |
| PATCH  | `/prompt-categories/{id}`              | `PromptWrite` | A, M, U                |
| DELETE | `/prompt-categories/{id}`              | `PromptWrite` | A, M, U                |
| GET    | `/category-automations`                | (default)     | Auth (any role)        |
| GET    | `/category-automations/{category}`     | (default)     | Auth                   |
| PUT    | `/category-automations/{category}`     | (default)     | Auth                   |
| POST   | `/category-automations/analyze`        | (default)     | Auth                   |
| GET    | `/settings/system-prompt`              | `[Authorize]` | Auth                   |
| PUT    | `/settings/system-prompt`              | `[Authorize]` | Auth                   |

> `PromptDelete` and `PromptShare` policies exist but are not enforced — delete uses `PromptWrite`. `category-automations` and `settings/system-prompt` are intentionally per-user resources and only require an authenticated identity.

### LLM settings (`/settings/llm`) — class-level `[Authorize]`

| Method | Route                                  | Policy             | Roles                  |
|--------|----------------------------------------|--------------------|------------------------|
| GET    | `/settings/llm/providers`              | (default auth)     | Auth                   |
| POST   | `/settings/llm/providers`              | `SystemConfigure`  | A                      |
| POST   | `/settings/llm/providers/test`         | `SystemConfigure`  | A                      |
| GET    | `/settings/llm/default-model`          | (default auth)     | Auth                   |
| GET    | `/settings/llm/presets`                | (default auth)     | Auth                   |
| POST   | `/settings/llm/default-model`          | (default auth)     | Auth                   |

### Users (`/admin/users`) — `UsersAdminController`

| Method | Route                                | Policy        | Roles  |
|--------|--------------------------------------|---------------|--------|
| GET    | `/admin/users`                       | `UserRead`    | A, M   |
| GET    | `/admin/users/{id}`                  | `UserRead`    | A, M   |
| POST   | `/admin/users/{id}/deactivate`       | `UserWrite`   | A      |
| POST   | `/admin/users/{id}/reactivate`       | `UserWrite`   | A      |
| DELETE | `/admin/users/{id}`                  | `UserDelete`  | A      |
| GET    | `/admin/users/{id}/deprovision-status` | `UserRead`  | A, M   |

### Groups (`/admin/groups`) — class-level `GroupAdmin`

The class declares `[Authorize(Policy = "GroupAdmin")]`. Method-level `[Authorize(Policy = …)]` attributes **override** the class-level one in ASP.NET Core authorization — the result is the union of those evaluated for that action only. Listed below per attribute actually present on each method.

| Method | Route                                       | Effective policy | Roles  |
|--------|---------------------------------------------|------------------|--------|
| POST   | `/admin/groups`                             | `GroupAdmin`     | A      |
| GET    | `/admin/groups`                             | `GroupRead`      | A, M   |
| GET    | `/admin/groups/{groupId}`                   | `GroupRead`      | A, M   |
| PUT    | `/admin/groups/{groupId}`                   | `GroupAdmin`     | A      |
| DELETE | `/admin/groups/{groupId}`                   | `GroupAdmin`     | A      |
| POST   | `/admin/groups/{groupId}/members`           | `GroupAdmin`     | A      |
| DELETE | `/admin/groups/{groupId}/members/{uid}`     | `GroupAdmin`     | A      |

> `group:write` (granted to manager) is not currently used by any endpoint.

### Audit & system administration

| Method | Route                                       | Policy           | Roles  |
|--------|---------------------------------------------|------------------|--------|
| GET    | `/admin/audit`                              | `SystemAudit`    | A, M   |
| GET    | `/admin/audit/webhooks`                     | `SystemAudit`    | A, M   |
| POST   | `/admin/audit/webhooks`                     | `SystemAudit`    | A, M   |
| DELETE | `/admin/audit/webhooks/{id}`                | `SystemAudit`    | A, M   |
| POST   | `/admin/audit/webhooks/{id}/test`           | `SystemAudit`    | A, M   |
| POST   | `/admin/api-keys`                           | `SystemApiKeys`  | A      |
| GET    | `/admin/api-keys`                           | `SystemApiKeys`  | A      |
| DELETE | `/admin/api-keys/{keyId}`                   | `SystemApiKeys`  | A      |
| POST   | `/admin/api-keys/{keyId}/rotate`            | `SystemApiKeys`  | A      |
| GET    | `/admin/scim-tokens`                        | `SystemApiKeys`  | A      |
| POST   | `/admin/scim-tokens`                        | `SystemApiKeys`  | A      |
| DELETE | `/admin/scim-tokens/{id}`                   | `SystemApiKeys`  | A      |

### SCIM v2 (`/scim/v2/Users`, `/scim/v2/Groups`)

SCIM controllers are guarded by `[Authorize(AuthenticationSchemes = "ScimBearer")]` — they are **not** behind the role/permission system. Any holder of a valid SCIM token (issued via `/admin/scim-tokens`, which requires `SystemApiKeys` ⇒ admin) can call every SCIM endpoint:

- `GET/POST/PATCH/DELETE /scim/v2/Users[/{id}]`
- `GET/POST/PATCH/DELETE /scim/v2/Groups[/{id}]`

---

## 6. Quick "who can do what" summary

- **Admin** — every endpoint.
- **Manager** — everything `user` can do, **plus** create/update/disable connectors, run OAuth, trigger ingestion, share prompts, query/admin retrieval, list users, list/manage members of groups (read-only for now via `GroupRead`; `GroupAdmin`-gated mutations stay admin-only), and read the audit log.
- **User** — chat/memory CRUD, read connectors and connector definitions, view ingestion, prompt CRUD (no share), retrieval query, LLM provider read, system-prompt read/write (self), category-automation CRUD (self).
- **Viewer** — read-only across chat, memory, prompts, connectors, ingestion, retrieval query.
- **ServiceAccount** — no seeded permissions; usable only via custom `role_permission` grants or by carrying an API key whose owner has additional roles.

---

## 7. Gaps observed (informational, not part of the matrix)

These do not affect the matrix above but were noticed during review:

1. **Unused policies.** `ChatDelete`, `ChatShare`, `MemoryDelete`, `ConnectorDelete`, `PromptDelete`, `PromptShare`, `IngestionTrigger`, `RetrievalQuery`, `RetrievalAdmin`, and `group:write` are defined and seeded but never used by any controller. Effective enforcement collapses several distinct permissions into the broader `*Write` policy.
2. **Connector delete is `ConnectorWrite`, not `ConnectorDelete`.** `manager` can delete connectors despite lacking `connector:delete`.
3. **`PromptDelete` not enforced.** Same shape — `manager`/`user` can delete via `PromptWrite`.
4. **Group mutations require full `GroupAdmin`.** `manager` was granted `group:write` but no endpoint accepts it; in practice only `admin` can create or modify groups today.
5. **SCIM endpoints bypass RBAC entirely** — any token holder can do anything inside SCIM, so token issuance (gated by `SystemApiKeys` = admin) is the only choke point.
6. **Service-account role is inert.** Without per-deployment `role_permission` rows, assigning it grants nothing.
