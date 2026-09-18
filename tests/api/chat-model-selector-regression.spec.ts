import { APIRequestContext, APIResponse } from '@playwright/test';
import { test, expect } from '../testLogger';
import { AuthRole } from '../../src/api/models/auth';
import { AuthRepository } from '../../src/api/repositories/AuthRepository';
import { ChatRepository } from '../../src/api/repositories/ChatRepository';
import { DBTool } from '../../src/db/DBTool';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';

interface ModelInfo {
  id: string;
  displayName: string;
  providerId: string;
  isDefault: boolean;
}

interface ProviderInfo {
  id: string;
  displayName: string;
  isConfigured: boolean;
  models: ModelInfo[];
}

interface ProvidersResponse {
  providers: ProviderInfo[];
  defaultModelId: string | null;
}

interface DefaultModelResponse {
  modelId: string | null;
}

interface PresetInfo {
  id: string;
  displayName: string;
  chain: string[];
}

interface UserSettingRow {
  [column: string]: unknown;
  id: number | string;
  user_entity_id: string;
  key: string;
  value: string;
  updated_utc: Date;
}

interface MessageRoutingRow {
  [column: string]: unknown;
  id: number | string;
  session_id: number | string;
  model_provider: string | null;
  model_name: string | null;
  status: string;
  selection_mode: string | null;
  tier_chosen: string | null;
  model_selected: string | null;
  score_final: string | null;
  tier_dropped: string | null;
  unavailable_reasons: unknown;
}

interface UnavailableReason {
  modelId: string;
  reason: string;
}

interface CorporateContext {
  headers: Record<string, string>;
  userEntityId: string;
}

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
const chatAuthRole: AuthRole = 'admin';
const chatWriteRoles: AuthRole[] = ['admin', 'manager', 'user'];
const disabledModelId = 'anthropic/claude-sonnet-5';

class ChatModelSelectorDb extends DBTool {
  public getDefaultModelRows(userEntityId: string): Promise<UserSettingRow[]> {
    return this.selectAction<UserSettingRow>(`
      SELECT id, user_entity_id, key, value, updated_utc
      FROM ops.user_setting
      WHERE key = 'llm.default-model'
        AND user_entity_id = ${sqlLiteral(userEntityId)}
      ORDER BY id
    `);
  }

  public getAssistantRouting(assistantMessageId: number): Promise<MessageRoutingRow[]> {
    if (!Number.isSafeInteger(assistantMessageId) || assistantMessageId <= 0) {
      throw new Error(`Invalid assistant message id: ${assistantMessageId}`);
    }

    return this.selectAction<MessageRoutingRow>(`
      SELECT m.id,
             m.session_id,
             m.model_provider,
             m.model_name,
             m.status,
             m.answer_log_json::jsonb #>> '{modelSelection,selectionMode}' AS selection_mode,
             m.answer_log_json::jsonb #>> '{modelSelection,tierChosen}' AS tier_chosen,
             m.answer_log_json::jsonb #>> '{modelSelection,modelSelected}' AS model_selected,
             m.answer_log_json::jsonb #>> '{modelSelection,scoreFinal}' AS score_final,
             m.answer_log_json::jsonb #>> '{modelSelection,tierDropped}' AS tier_dropped,
             m.answer_log_json::jsonb #>  '{modelSelection,unavailableReasons}' AS unavailable_reasons
      FROM chat.message m
      WHERE m.id = ${assistantMessageId}
        AND m.role = 'assistant'
      LIMIT 1
    `);
  }
}

function sqlLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function safeBody(body: string): string {
  return body.replace(/\s+/g, ' ').trim().slice(0, 800);
}

function normalizeId(value: string | null | undefined): string | null {
  return value?.trim().toLowerCase() ?? null;
}

async function expectJsonResponse<T>(
  response: APIResponse,
  expectedStatus: number,
  context: string
): Promise<T> {
  const body = await response.text();
  expect(
    response.status(),
    `${context}: expected HTTP ${expectedStatus}, received ${response.status()}; body=${safeBody(body)}`
  ).toBe(expectedStatus);

  try {
    return JSON.parse(body) as T;
  } catch (error) {
    throw new Error(
      `${context}: response is not valid JSON; body=${safeBody(body)}; error=${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

async function expectStatus(
  response: APIResponse,
  expectedStatus: number,
  context: string
): Promise<string> {
  const body = await response.text();
  expect(
    response.status(),
    `${context}: expected HTTP ${expectedStatus}, received ${response.status()}; body=${safeBody(body)}`
  ).toBe(expectedStatus);
  return body;
}

async function getCorporateAccessToken(request: APIRequestContext): Promise<string> {
  const configuredToken = (process.env.CMS_ADMIN_ACCESS_TOKEN ?? process.env.CMS_ACCESS_TOKEN)
    ?.trim()
    .replace(/^Bearer\s+/i, '');
  if (configuredToken) {
    return configuredToken;
  }

  try {
    return (await new AuthTokenProvider(request).getToken(chatAuthRole)).accessToken;
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new Error(
      `${details}. If the Keycloak client has Direct Access Grants disabled, ` +
        'set CMS_ADMIN_ACCESS_TOKEN to a valid Corporate admin access token obtained through the normal OIDC login flow.'
    );
  }
}

async function getCorporateContext(request: APIRequestContext): Promise<CorporateContext> {
  expect(
    chatWriteRoles,
    `CHAT_AUTH_ROLE=${chatAuthRole} cannot call POST /chat. Use one of: ${chatWriteRoles.join(', ')}.`
  ).toContain(chatAuthRole);

  const accessToken = await getCorporateAccessToken(request);
  const authRepository = new AuthRepository(request, apiBaseUrl).withBearerToken(accessToken);

  const modeResponse = await authRepository.getModeRaw();
  const mode = await authRepository.parseModeResponse(modeResponse);
  expect(modeResponse.status(), '[preflight] GET /auth/mode must return HTTP 200').toBe(200);
  expect(mode.errors, mode.errors.join('\n')).toHaveLength(0);
  expect(mode.body?.mode, '[preflight] LocalApi must run in Corporate mode').toBe('Corporate');

  const meResponse = await authRepository.getMeRaw();
  const me = await authRepository.parseMeResponse(meResponse);
  expect(meResponse.status(), '[preflight] GET /auth/me must return HTTP 200').toBe(200);
  expect(me.errors, me.errors.join('\n')).toHaveLength(0);
  expect(me.body?.id, '[preflight] GET /auth/me must return the Corporate user entity id').toBeTruthy();
  expect(
    me.body?.roles.map((role) => role.toLowerCase()),
    `[preflight] Corporate token must contain role=${chatAuthRole}`
  ).toContain(chatAuthRole.toLowerCase());

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json'
  };
  const providersResponse = await request.get(`${apiBaseUrl}/settings/llm/providers`, { headers });
  const providersBody = await providersResponse.text();
  if (providersResponse.status() === 401 || providersResponse.status() === 403) {
    throw new Error(
      `[preflight] Corporate authentication failed for GET /settings/llm/providers: ` +
        `HTTP ${providersResponse.status()}; body=${safeBody(providersBody)}`
    );
  }
  expect(
    providersResponse.status(),
    `[preflight] GET /settings/llm/providers must return HTTP 200; body=${safeBody(providersBody)}`
  ).toBe(200);

  return { headers, userEntityId: me.body!.id };
}

async function getProviders(
  request: APIRequestContext,
  headers: Record<string, string>,
  caseId: string
): Promise<ProvidersResponse> {
  return expectJsonResponse<ProvidersResponse>(
    await request.get(`${apiBaseUrl}/settings/llm/providers`, { headers }),
    200,
    `[${caseId}] GET /settings/llm/providers`
  );
}

async function getPresets(
  request: APIRequestContext,
  headers: Record<string, string>,
  caseId: string
): Promise<PresetInfo[]> {
  return expectJsonResponse<PresetInfo[]>(
    await request.get(`${apiBaseUrl}/settings/llm/presets`, { headers }),
    200,
    `[${caseId}] GET /settings/llm/presets`
  );
}

async function getStoredDefault(
  request: APIRequestContext,
  headers: Record<string, string>,
  caseId: string
): Promise<string | null> {
  const body = await expectJsonResponse<DefaultModelResponse>(
    await request.get(`${apiBaseUrl}/settings/llm/default-model`, { headers }),
    200,
    `[${caseId}] GET /settings/llm/default-model`
  );
  return body.modelId;
}

async function saveDefault(
  request: APIRequestContext,
  headers: Record<string, string>,
  modelId: string | null,
  caseId: string
): Promise<void> {
  await expectStatus(
    await request.post(`${apiBaseUrl}/settings/llm/default-model`, {
      headers,
      data: { modelId }
    }),
    200,
    `[${caseId}] POST /settings/llm/default-model modelId=${modelId ?? 'null'}`
  );
}

async function restoreDefault(
  request: APIRequestContext,
  headers: Record<string, string>,
  originalDefault: string | null,
  caseId: string
): Promise<void> {
  await saveDefault(request, headers, originalDefault, `${caseId} cleanup`);
  const restored = await getStoredDefault(request, headers, `${caseId} cleanup`);
  expect(restored, `[${caseId}] cleanup did not restore the original default model`).toBe(
    originalDefault
  );
}

async function sendMarkerQuestion(
  request: APIRequestContext,
  headers: Record<string, string>,
  model: string,
  marker: string,
  caseId: string
): Promise<{ assistantMessageId: number; sessionId: number }> {
  const chatRepository = new ChatRepository(request, apiBaseUrl).withAuthorizationHeader(
    headers.Authorization
  );
  const response = await chatRepository.sendChatRaw({
    query: `Reply with exactly: ${marker}`,
    model,
    includeAnswerLog: true
  });

  if (!response.ok()) {
    await expectStatus(response, 200, `[${caseId}] POST /chat model=${model}`);
  }

  const parsed = await chatRepository.parseChatResponse(response);
  expect(parsed.errors, parsed.errors.join('\n')).toHaveLength(0);
  expect(parsed.body?.answer.trim(), `[${caseId}] chat answer must match the requested marker`).toBe(
    marker
  );
  expect(
    parsed.body?.assistantMessageId,
    `[${caseId}] POST /chat must return assistantMessageId for the DB routing check`
  ).toEqual(expect.any(Number));
  expect(parsed.body?.sessionId, `[${caseId}] POST /chat must return sessionId`).toEqual(
    expect.any(Number)
  );

  return {
    assistantMessageId: parsed.body!.assistantMessageId!,
    sessionId: parsed.body!.sessionId
  };
}

function configuredCompoundIds(providers: ProvidersResponse): Set<string> {
  return new Set(
    providers.providers
      .filter((provider) => provider.isConfigured)
      .flatMap((provider) =>
        provider.models.map((model) => `${provider.id}/${model.id}`.toLowerCase())
      )
  );
}

function parseUnavailableReasons(value: unknown): UnavailableReason[] {
  if (Array.isArray(value)) {
    return value as UnavailableReason[];
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as UnavailableReason[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function timestamp(value: Date): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function addManualUiNote(caseId: string, description: string): void {
  test.info().annotations.push({
    type: 'manual-ui-check',
    description: `${caseId}: ${description}`
  });
}

test.describe.serial(
  'Chat model selector regression preparation',
  { tag: ['@api', '@corporate', '@chat-model-selector'] },
  () => {
    test('[CMS-08] Selector IDs are handled case-insensitively', async ({ request }) => {
      const caseId = 'CMS-08';
      const { headers } = await getCorporateContext(request);
      const db = new ChatModelSelectorDb();
      const originalDefault = await getStoredDefault(request, headers, caseId);
      const mixedCaseThinking = 'PrEsEt:ThInKiNg';

      addManualUiNote(
        caseId,
        'refresh Chat and verify exactly one Thinking row is selected; after AUTO verify Automatic'
      );

      try {
        await saveDefault(request, headers, mixedCaseThinking, caseId);
        const providers = await getProviders(request, headers, caseId);
        expect(
          normalizeId(providers.defaultModelId),
          `[${caseId}] mixed-case selector must resolve to Thinking`
        ).toBe('preset:thinking');

        const thinkingPreset = (await getPresets(request, headers, caseId)).find(
          (preset) => normalizeId(preset.id) === 'preset:thinking'
        );
        expect(thinkingPreset, `[${caseId}] Thinking preset must be present`).toBeTruthy();

        const chat = await sendMarkerQuestion(
          request,
          headers,
          mixedCaseThinking,
          'CMS-CASE-INSENSITIVE',
          caseId
        );
        const routingRows = await db.getAssistantRouting(chat.assistantMessageId);
        expect(routingRows, `[${caseId}] assistant routing row must exist`).toHaveLength(1);
        const routing = routingRows[0];
        expect(normalizeId(routing.selection_mode)).toBe('preset:thinking');
        expect(routing.tier_chosen, `[${caseId}] preset routing must not run the heuristic`).toBeNull();
        expect(routing.score_final, `[${caseId}] preset routing must not have a heuristic score`).toBeNull();
        expect(
          thinkingPreset!.chain.map((id) => id.toLowerCase()),
          `[${caseId}] selected model must belong to the Premium/Thinking chain`
        ).toContain(normalizeId(routing.model_selected));
        expect(normalizeId(`${routing.model_provider}/${routing.model_name}`)).toBe(
          normalizeId(routing.model_selected)
        );

        await saveDefault(request, headers, 'AUTO', caseId);
        const automaticProviders = await getProviders(request, headers, caseId);
        expect(normalizeId(automaticProviders.defaultModelId)).toBe('auto');
      } finally {
        await restoreDefault(request, headers, originalDefault, caseId);
      }
    });

    test('[CMS-09] Invalid defaults are rejected without changing the saved value', async ({
      request
    }) => {
      const caseId = 'CMS-09';
      const { headers, userEntityId } = await getCorporateContext(request);
      const db = new ChatModelSelectorDb();
      const originalDefault = await getStoredDefault(request, headers, caseId);

      addManualUiNote(caseId, 'refresh the model picker and verify it remains on Automatic');

      try {
        await saveDefault(request, headers, 'auto', caseId);
        const beforeRows = await db.getDefaultModelRows(userEntityId);
        expect(beforeRows, `[${caseId}] exactly one working default row must exist`).toHaveLength(1);
        expect(normalizeId(beforeRows[0].value)).toBe('auto');

        const providers = await getProviders(request, headers, caseId);
        const unconfiguredProvider = providers.providers.find(
          (provider) => !provider.isConfigured && provider.models.length > 0
        );
        expect(
          unconfiguredProvider,
          `[${caseId}] precondition failed: no unconfigured provider with a known model was returned`
        ).toBeTruthy();

        const invalidIds = [
          'not-a-selector',
          'preset:does-not-exist',
          'google/claude-sonnet-4-6',
          `${unconfiguredProvider!.id}/${unconfiguredProvider!.models[0].id}`
        ];

        for (const modelId of invalidIds) {
          const response = await request.post(`${apiBaseUrl}/settings/llm/default-model`, {
            headers,
            data: { modelId }
          });
          const body = await expectStatus(
            response,
            400,
            `[${caseId}] invalid modelId=${modelId}`
          );
          expect(
            safeBody(body).length,
            `[${caseId}] invalid modelId=${modelId} must return a meaningful error message`
          ).toBeGreaterThan(0);
          expect(body.toLowerCase(), `[${caseId}] error must identify a model-selection problem`).toMatch(
            /model|provider|preset|selector/
          );
        }

        const afterProviders = await getProviders(request, headers, caseId);
        expect(normalizeId(afterProviders.defaultModelId)).toBe('auto');

        const afterRows = await db.getDefaultModelRows(userEntityId);
        expect(afterRows, `[${caseId}] invalid writes must not create duplicate setting rows`).toHaveLength(
          1
        );
        expect(afterRows[0].value).toBe(beforeRows[0].value);
        expect(timestamp(afterRows[0].updated_utc)).toBe(timestamp(beforeRows[0].updated_utc));
      } finally {
        await restoreDefault(request, headers, originalDefault, caseId);
      }
    });

    test('[CMS-10] Disabled model is hidden, rejected, and skipped by the Fast preset', async ({
      request
    }) => {
      const caseId = 'CMS-10';
      const { headers, userEntityId } = await getCorporateContext(request);
      const db = new ChatModelSelectorDb();
      const originalDefault = await getStoredDefault(request, headers, caseId);

      addManualUiNote(
        caseId,
        'verify the disabled model is absent from More Models and Fast remains selected during chat'
      );

      try {
        const beforeRows = await db.getDefaultModelRows(userEntityId);
        const providers = await getProviders(request, headers, caseId);
        const visibleCompoundIds = providers.providers.flatMap((provider) =>
          provider.models.map((model) => `${provider.id}/${model.id}`.toLowerCase())
        );
        expect(
          visibleCompoundIds,
          `[${caseId}] precondition failed or regression detected: ${disabledModelId} must be hidden`
        ).not.toContain(disabledModelId);

        const presets = await getPresets(request, headers, caseId);
        const fastPreset = presets.find((preset) => normalizeId(preset.id) === 'preset:fast');
        expect(fastPreset, `[${caseId}] Fast preset must be present`).toBeTruthy();
        expect(
          fastPreset!.chain.map((id) => id.toLowerCase()),
          `[${caseId}] test environment must use a Fast chain containing ${disabledModelId}`
        ).toContain(disabledModelId);

        const availableModels = configuredCompoundIds(providers);
        const expectedFallback = fastPreset!.chain.find((id) => availableModels.has(id.toLowerCase()));
        expect(
          expectedFallback,
          `[${caseId}] OpenAI or another fallback model in the Fast chain must be configured`
        ).toBeTruthy();
        expect(normalizeId(expectedFallback)).not.toBe(disabledModelId);

        const disabledResponse = await request.post(`${apiBaseUrl}/settings/llm/default-model`, {
          headers,
          data: { modelId: disabledModelId }
        });
        const disabledBody = await expectStatus(
          disabledResponse,
          400,
          `[${caseId}] disabled default model`
        );
        expect(disabledBody.toLowerCase()).toContain('disabled');

        expect(await getStoredDefault(request, headers, caseId)).toBe(originalDefault);
        const afterRejectedWriteRows = await db.getDefaultModelRows(userEntityId);
        expect(afterRejectedWriteRows).toHaveLength(beforeRows.length);
        if (beforeRows.length === 1) {
          expect(afterRejectedWriteRows[0].value).toBe(beforeRows[0].value);
          expect(timestamp(afterRejectedWriteRows[0].updated_utc)).toBe(
            timestamp(beforeRows[0].updated_utc)
          );
        }

        await saveDefault(request, headers, 'preset:fast', caseId);
        expect(normalizeId(await getStoredDefault(request, headers, caseId))).toBe('preset:fast');

        const chat = await sendMarkerQuestion(
          request,
          headers,
          'preset:fast',
          'CMS-DISABLED-SKIPPED',
          caseId
        );
        const routingRows = await db.getAssistantRouting(chat.assistantMessageId);
        expect(routingRows, `[${caseId}] assistant routing row must exist`).toHaveLength(1);
        const routing = routingRows[0];
        expect(normalizeId(routing.selection_mode)).toBe('preset:fast');
        expect(normalizeId(routing.model_selected)).toBe(normalizeId(expectedFallback));
        expect(normalizeId(`${routing.model_provider}/${routing.model_name}`)).toBe(
          normalizeId(expectedFallback)
        );
        expect(routing.tier_chosen, `[${caseId}] preset routing must not run the heuristic`).toBeNull();
        expect(routing.score_final, `[${caseId}] preset routing must not have a heuristic score`).toBeNull();

        const unavailableReasons = parseUnavailableReasons(routing.unavailable_reasons);
        expect(
          unavailableReasons.some(
            (reason) =>
              normalizeId(reason.modelId) === disabledModelId &&
              reason.reason.toLowerCase() === 'disabled'
          ),
          `[${caseId}] unavailableReasons must contain ${disabledModelId} with reason Disabled`
        ).toBe(true);
      } finally {
        await restoreDefault(request, headers, originalDefault, caseId);
      }
    });
  }
);
