# API Overview

Source: `swagger.json` in repo root.

## Endpoints

### /admin

#### GET `/admin/connectors/definitions`
- Response 200: `application/json`
- Type: `array`
- Items: `ConnectorDefinitionContract`

#### POST `/admin/connectors/rescan`
- No request/response schema details in spec.

#### GET `/admin/instances`
Parameters:
- Parameter `tenantId` (query, optional): `string`
- Parameter `enabled` (query, optional): `boolean`
- Response 200: `application/json`
- Type: `array`
- Items: `ConnectorInstanceModel`

#### POST `/admin/instances`
- Request body: `application/json` -> `ConnectorInstanceCreateModel`
- Response 200: `application/json`
- Type: `integer`
- Format: `int64`

#### DELETE `/admin/instances/{id}`
Parameters:
- Parameter `id` (path, required): `integer`

#### GET `/admin/instances/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Response 200: `application/json` -> `ConnectorInstanceModel`

#### PUT `/admin/instances/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Request body: `application/json` -> `ConnectorInstanceUpdateModel`

#### POST `/admin/instances/{id}/call/{methodName}`
Parameters:
- Parameter `id` (path, required): `integer`
- Parameter `methodName` (path, required): `string`
- Request body: `application/json`
- Type: `object`

#### POST `/admin/instances/{id}/disable`
Parameters:
- Parameter `id` (path, required): `integer`

#### POST `/admin/instances/{id}/enable`
Parameters:
- Parameter `id` (path, required): `integer`

### /chat

#### POST `/chat`
- Request body: `application/json` -> `ChatRequest`
- Response 200: `application/json` -> `ChatResponse`

#### POST `/chat/attachments`
- Request body: `multipart/form-data`
- Type: `object`
Properties:
- Property `file` (optional): `string` (binary)
- Response 200: `application/json` -> `UploadAttachmentResponse`

#### DELETE `/chat/attachments/{id}`
Parameters:
- Parameter `id` (path, required): `integer`

#### GET `/chat/attachments/{id}`
Parameters:
- Parameter `id` (path, required): `integer`

#### GET `/chat/attachments/{id}/metadata`
Parameters:
- Parameter `id` (path, required): `integer`
- Response 200: `application/json` -> `ChatAttachmentModel`

#### GET `/chat/messages/{messageId}/answer-log`
Parameters:
- Parameter `messageId` (path, required): `integer`

#### GET `/chat/sessions`
Parameters:
- Parameter `includeArchived` (query, optional): `boolean`
- Response 200: `application/json`
- Type: `array`
- Items: `ChatSessionModel`

#### POST `/chat/sessions`
- Request body: `application/json` -> `ChatSessionCreateModel`
- Response 200: `application/json` -> `ChatSessionModel`

#### GET `/chat/sessions/archived`
- Response 200: `application/json`
- Type: `array`
- Items: `ChatSessionModel`

#### DELETE `/chat/sessions/{sessionId}`
Parameters:
- Parameter `sessionId` (path, required): `integer`

#### GET `/chat/sessions/{sessionId}`
Parameters:
- Parameter `sessionId` (path, required): `integer`
- Response 200: `application/json` -> `ChatSessionModel`

#### PATCH `/chat/sessions/{sessionId}`
Parameters:
- Parameter `sessionId` (path, required): `integer`
- Request body: `application/json` -> `ChatSessionUpdateModel`

#### GET `/chat/sessions/{sessionId}/messages`
Parameters:
- Parameter `sessionId` (path, required): `integer`
- Parameter `limit` (query, optional): `integer`
- Response 200: `application/json`
- Type: `array`
- Items: `ChatMessageModel`

#### POST `/chat/stream`
- Request body: `application/json` -> `ChatRequest`

### /health

#### GET `/health`
- No request/response schema details in spec.

### /oauth

#### GET `/oauth/callback/{provider}`
Parameters:
- Parameter `provider` (path, required): `string`
- Parameter `code` (query, optional): `string`
- Parameter `state` (query, optional): `string`

#### GET `/oauth/status/{state}`
Parameters:
- Parameter `state` (path, required): `string`
- Response 200: `application/json` -> `OAuthStatusResponse`

#### POST `/oauth/{provider}/start`
Parameters:
- Parameter `provider` (path, required): `string`
- Request body: `application/json` -> `OAuthStartRequest`
- Response 200: `application/json` -> `OAuthStartResponse`

### /prompt-packages

#### GET `/prompt-packages`
- Response 200: `application/json`
- Type: `array`
- Items: `PromptPackageModel`

#### POST `/prompt-packages`
- Request body: `application/json` -> `CreatePackageRequest`
- Response 200: `application/json` -> `PromptPackageModel`

#### GET `/prompt-packages/export/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Response 200: `application/json` -> `PromptPackageExport`

#### POST `/prompt-packages/import`
- Request body: `application/json` -> `PromptPackageExport`
- Response 200: `application/json` -> `PromptPackageModel`

#### DELETE `/prompt-packages/{id}`
Parameters:
- Parameter `id` (path, required): `integer`

#### GET `/prompt-packages/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Response 200: `application/json` -> `PromptPackageModel`

#### PATCH `/prompt-packages/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Request body: `application/json` -> `UpdatePackageRequest`

#### GET `/prompt-packages/{packageId}/prompts`
Parameters:
- Parameter `packageId` (path, required): `integer`
- Response 200: `application/json`
- Type: `array`
- Items: `PromptTemplateModel`

#### POST `/prompt-packages/{packageId}/prompts`
Parameters:
- Parameter `packageId` (path, required): `integer`
- Request body: `application/json` -> `CreatePromptRequest`
- Response 200: `application/json` -> `PromptTemplateModel`

### /prompts

#### GET `/prompts`
- Response 200: `application/json`
- Type: `array`
- Items: `PromptTemplateModel`

#### DELETE `/prompts/{id}`
Parameters:
- Parameter `id` (path, required): `integer`

#### GET `/prompts/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Response 200: `application/json` -> `PromptTemplateModel`

#### PATCH `/prompts/{id}`
Parameters:
- Parameter `id` (path, required): `integer`
- Request body: `application/json` -> `UpdatePromptRequest`

### /settings

#### GET `/settings/llm/default-model`
- Response 200: `application/json` -> `DefaultModelResponse`

#### POST `/settings/llm/default-model`
- Request body: `application/json` -> `SaveDefaultModelRequest`

#### GET `/settings/llm/providers`
- Response 200: `application/json` -> `ProvidersResponse`

#### POST `/settings/llm/providers`
- Request body: `application/json` -> `SaveProviderRequest`

#### POST `/settings/llm/providers/test`
- Request body: `application/json` -> `TestProviderRequest`
- Response 200: `application/json` -> `TestProviderResponse`

## Schemas (Referenced by Endpoints)

### `ChatAttachmentModel`
- Type: `object`
Properties:
- Property `id` (optional): `integer` (int64)
- Property `fileName` (optional): `string`
- Property `mimeType` (optional): `string`
- Property `sizeBytes` (optional): `integer` (int64)
- Property `fileHash` (optional): `string`
- Property `createdUtc` (optional): `string` (date-time)

### `ChatRequest`
- Type: `object`
Properties:
- Property `query` (optional): `string`
- Property `sessionId` (optional): `integer` (int64)
- Property `retryLatest` (optional): `boolean`
- Property `model` (optional): `string`
- Property `attachmentIds` (optional): `array`
- Property `includeAnswerLog` (optional): `boolean`
- Property `windowContext` (optional): `WindowContext`

### `ChatResponse`
- Type: `object`
Properties:
- Property `answer` (optional): `string`
- Property `citations` (optional): `array`
- Property `sessionId` (optional): `integer` (int64)
- Property `userMessageId` (optional): `integer` (int64)
- Property `assistantMessageId` (optional): `integer` (int64)
- Property `createdAtUtc` (optional): `string` (date-time)
- Property `answerLog` (optional): `AnswerLog`

### `ChatSessionCreateModel`
- Type: `object`
Properties:
- Property `tenantId` (optional): `string`
- Property `title` (optional): `string`

### `ChatSessionModel`
- Type: `object`
Properties:
- Property `id` (optional): `integer` (int64)
- Property `tenantId` (optional): `string`
- Property `title` (optional): `string`
- Property `createdUtc` (optional): `string` (date-time)
- Property `updatedUtc` (optional): `string` (date-time)
- Property `lastMessageUtc` (optional): `string` (date-time)
- Property `summary` (optional): `string`
- Property `archived` (optional): `boolean`
- Property `isDeleted` (optional): `boolean`

### `ChatSessionUpdateModel`
- Type: `object`
Properties:
- Property `title` (optional): `string`
- Property `archived` (optional): `boolean`
- Property `summary` (optional): `string`

### `ConnectorInstanceCreateModel`
- Type: `object`
Properties:
- Property `tenantId` (optional): `string`
- Property `connectorId` (optional): `string`
- Property `displayName` (optional): `string`
- Property `settingsJson` (optional): `string`
- Property `enabled` (optional): `boolean`
- Property `status` (optional): `ConnectorInstanceStatus`
- Property `error` (optional): `string`

### `ConnectorInstanceModel`
- Type: `object`
Properties:
- Property `id` (optional): `integer` (int64)
- Property `tenantId` (optional): `string`
- Property `connectorId` (optional): `string`
- Property `displayName` (optional): `string`
- Property `enabled` (optional): `boolean`
- Property `settingsJson` (optional): `string`
- Property `status` (optional): `ConnectorInstanceStatus`
- Property `error` (optional): `string`
- Property `createdUtc` (optional): `string` (date-time)
- Property `updatedUtc` (optional): `string` (date-time)
- Property `totalItemsProcessed` (optional): `integer` (int32)
- Property `lastSyncUtc` (optional): `string` (date-time)
- Property `syncPhase` (optional): `string`
- Property `entityResolutionCompleted` (optional): `integer` (int32)

### `ConnectorInstanceUpdateModel`
- Type: `object`
Properties:
- Property `displayName` (optional): `string`
- Property `settingsJson` (optional): `string`
- Property `enabled` (optional): `boolean`
- Property `status` (optional): `ConnectorInstanceStatus`
- Property `error` (optional): `string`

### `CreatePackageRequest`
- Type: `object`
Properties:
- Property `name` (optional): `string`
- Property `description` (optional): `string`

### `CreatePromptRequest`
- Type: `object`
Properties:
- Property `name` (optional): `string`
- Property `description` (optional): `string`
- Property `instructions` (optional): `string`

### `DefaultModelResponse`
- Type: `object`
Properties:
- Property `modelId` (optional): `string`

### `OAuthStartRequest`
- Type: `object`
Properties:
- Property `tenantId` (optional): `string`
- Property `provider` (optional): `string`
- Property `accountHint` (optional): `string`

### `OAuthStartResponse`
- Type: `object`
Properties:
- Property `authUrl` (optional): `string`
- Property `state` (optional): `string`

### `OAuthStatusResponse`
- Type: `object`
Properties:
- Property `state` (optional): `string`
- Property `status` (optional): `string`
- Property `provider` (optional): `string`
- Property `connectorId` (optional): `string`
- Property `instanceId` (optional): `integer` (int64)
- Property `error` (optional): `string`
- Property `createdUtc` (optional): `string` (date-time)

### `PromptPackageExport`
- Type: `object`
Properties:
- Property `exportId` (optional): `string`
- Property `name` (optional): `string`
- Property `description` (optional): `string`
- Property `prompts` (optional): `array`

### `PromptPackageModel`
- Type: `object`
Properties:
- Property `id` (optional): `integer` (int64)
- Property `tenantId` (optional): `string`
- Property `name` (optional): `string`
- Property `description` (optional): `string`
- Property `exportId` (optional): `string`
- Property `iconId` (optional): `integer` (int32)
- Property `createdUtc` (optional): `string` (date-time)
- Property `updatedUtc` (optional): `string` (date-time)

### `PromptTemplateModel`
- Type: `object`
Properties:
- Property `id` (optional): `integer` (int64)
- Property `tenantId` (optional): `string`
- Property `packageId` (optional): `integer` (int64)
- Property `name` (optional): `string`
- Property `description` (optional): `string`
- Property `instructions` (optional): `string`
- Property `createdUtc` (optional): `string` (date-time)
- Property `updatedUtc` (optional): `string` (date-time)

### `ProvidersResponse`
- Type: `object`
Properties:
- Property `providers` (optional): `array`
- Property `defaultModelId` (optional): `string`

### `SaveDefaultModelRequest`
- Type: `object`
Properties:
- Property `modelId` (optional): `string`

### `SaveProviderRequest`
- Type: `object`
Properties:
- Property `provider` (optional): `string`
- Property `apiKey` (optional): `string`
- Property `baseUrl` (optional): `string`

### `TestProviderRequest`
- Type: `object`
Properties:
- Property `provider` (optional): `string`
- Property `apiKey` (optional): `string`
- Property `baseUrl` (optional): `string`

### `TestProviderResponse`
- Type: `object`
Properties:
- Property `success` (optional): `boolean`
- Property `error` (optional): `string`

### `UpdatePackageRequest`
- Type: `object`
Properties:
- Property `name` (optional): `string`
- Property `description` (optional): `string`

### `UpdatePromptRequest`
- Type: `object`
Properties:
- Property `name` (optional): `string`
- Property `description` (optional): `string`
- Property `instructions` (optional): `string`

### `UploadAttachmentResponse`
- Type: `object`
Properties:
- Property `attachmentId` (optional): `integer` (int64)
- Property `fileName` (optional): `string`
- Property `mimeType` (optional): `string`
- Property `sizeBytes` (optional): `integer` (int64)
- Property `fileHash` (optional): `string`
- Property `wasDeduped` (optional): `boolean`
