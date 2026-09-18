import { APIRequestContext, APIResponse } from '@playwright/test';
import { test, expect } from '../testLogger';
import { AuthRole } from '../../src/api/models/auth';
import { ChatRepository } from '../../src/api/repositories/ChatRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
const actionId = 'worldcentral-logbook';
const providerSchemaId = 'worldcentral-logbook:v1:provider';
const immutableTypeError =
  "a provider draft's type is resolved against WorldCentral's own type list when it is staged " +
  "— a patch cannot add, remove or change 'providerTypeName' or 'providerTypeId'.";
const allowedProviderNotes = 'QA-LPN-04 allowed edit';

interface ActionDraftResponse {
  draftId: number;
  actionId: string;
  schemaId: string;
  fields: Record<string, unknown>;
  status: string;
  recordId: string | null;
  recordUrl: string | null;
  httpStatus: number | null;
  errorSummary: string | null;
  displayIndex: number;
  createdAtUtc: string;
  updatedAtUtc: string;
  submittedAtUtc: string | null;
}

interface ResponseBody {
  text: string;
  json: unknown;
}

function getConfiguredDraftId(): number | null {
  const raw = process.env.LPN04_DRAFT_ID?.trim();
  if (!raw) return null;

  const draftId = Number(raw);
  if (!Number.isSafeInteger(draftId) || draftId <= 0) {
    throw new Error(`LPN04_DRAFT_ID must be a positive integer, got: ${raw}`);
  }

  return draftId;
}

function getAuthRole(envName: 'LPN04_AUTH_ROLE' | 'LPN09_AUTH_ROLE'): AuthRole {
  const role = (process.env[envName]?.trim().toLowerCase() ?? 'user') as AuthRole;
  const supportedRoles: AuthRole[] = ['admin', 'manager', 'user', 'viewer'];

  if (!supportedRoles.includes(role)) {
    throw new Error(
      `${envName} must be one of ${supportedRoles.join(', ')}, got: ${role}`
    );
  }

  return role;
}

async function getAccessToken(
  request: APIRequestContext,
  role: AuthRole,
  envName: 'LPN04_ACCESS_TOKEN' | 'LPN09_ACCESS_TOKEN'
): Promise<string> {
  const configuredToken = process.env[envName]?.trim().replace(/^Bearer\s+/i, '');
  if (configuredToken) return configuredToken;

  return (await new AuthTokenProvider(request).getToken(role)).accessToken;
}

function getDraftUrl(draftId: number): string {
  return `${apiBaseUrl}/api/actions/${actionId}/drafts/${draftId}`;
}

async function readResponseBody(response: APIResponse): Promise<ResponseBody> {
  const text = await response.text();
  try {
    return { text, json: JSON.parse(text) as unknown };
  } catch {
    return { text, json: null };
  }
}

function getApiError(body: ResponseBody): string {
  if (body.json && typeof body.json === 'object' && 'error' in body.json) {
    const error = (body.json as { error?: unknown }).error;
    if (typeof error === 'string') return error;
  }

  return body.text;
}

async function getDraft(
  request: APIRequestContext,
  draftId: number,
  headers: Record<string, string>
): Promise<{ response: APIResponse; body: ResponseBody; draft: ActionDraftResponse | null }> {
  const response = await request.get(getDraftUrl(draftId), { headers });
  const body = await readResponseBody(response);
  const draft = response.ok() ? (body.json as ActionDraftResponse) : null;
  return { response, body, draft };
}

async function listDrafts(
  request: APIRequestContext,
  headers: Record<string, string>,
  messageId?: number
): Promise<{ response: APIResponse; body: ResponseBody; drafts: ActionDraftResponse[] }> {
  const messageQuery = messageId === undefined ? '' : `?messageId=${messageId}`;
  const response = await request.get(
    `${apiBaseUrl}/api/actions/${actionId}/drafts${messageQuery}`,
    { headers }
  );
  const body = await readResponseBody(response);
  const drafts = response.ok() && Array.isArray(body.json)
    ? (body.json as ActionDraftResponse[])
    : [];
  return { response, body, drafts };
}

async function patchDraft(
  request: APIRequestContext,
  draftId: number,
  headers: Record<string, string>,
  fieldsPatch: Record<string, unknown>
): Promise<{ response: APIResponse; body: ResponseBody }> {
  const response = await request.patch(getDraftUrl(draftId), {
    headers,
    data: { fieldsPatch }
  });
  return { response, body: await readResponseBody(response) };
}

function findUnsupportedRetryAdvice(answer: string): string[] {
  return answer
    .split(/[.!?]\s+/)
    .filter((sentence) => /\b(retry|try again|repeat|send again)\b/i.test(sentence))
    .filter(
      (sentence) =>
        !/\b(not|won't|will not|cannot|can't|doesn't|does not)\b/i.test(sentence) &&
        !/\b(desktop app|desktop client|attached|connect(?:ed)?)\b/i.test(sentence)
    );
}

test.describe('WorldCentral Logbook API cases', {
  tag: ['@api', '@corporate', '@world-central', '@logbook']
}, () => {
  test('LPN-04 generic PATCH cannot replace either half of provider type', async ({
    request
  }, testInfo) => {
    const draftId = getConfiguredDraftId();
    test.skip(
      draftId === null,
      'Set LPN04_DRAFT_ID to a pending worldcentral-logbook provider draft owned by LPN04_AUTH_ROLE.'
    );
    if (draftId === null) return;

    const role = getAuthRole('LPN04_AUTH_ROLE');
    const accessToken = await getAccessToken(request, role, 'LPN04_ACCESS_TOKEN');
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };

    const initialResult = await test.step('Load and validate the prepared provider draft', async () => {
      const result = await getDraft(request, draftId, headers);
      expect(result.response.status(), result.body.text).toBe(200);
      expect(result.draft).not.toBeNull();
      return result.draft!;
    });

    expect(initialResult.draftId).toBe(draftId);
    expect(initialResult.actionId).toBe(actionId);
    expect(initialResult.schemaId).toBe(providerSchemaId);
    expect(initialResult.status).toBe('pending');
    expect(initialResult.fields.kind).toBe('provider');
    expect(initialResult.fields.providerTypeName).toEqual(expect.any(String));
    expect((initialResult.fields.providerTypeName as string).trim()).not.toBe('');
    expect(initialResult.fields.providerTypeId).toEqual(expect.any(Number));
    expect(Number.isInteger(initialResult.fields.providerTypeId)).toBe(true);

    const originalTypeName = initialResult.fields.providerTypeName;
    const originalTypeId = initialResult.fields.providerTypeId;
    const beforeList = await listDrafts(request, headers);
    expect(beforeList.response.status(), beforeList.body.text).toBe(200);
    expect(beforeList.drafts.some((draft) => draft.draftId === draftId)).toBe(true);
    const draftIdsBefore = beforeList.drafts.map((draft) => draft.draftId).sort((a, b) => a - b);

    const observations: Record<string, unknown> = {
      draftId,
      role,
      originalTypeName,
      originalTypeId
    };

    try {
      const patchName = await test.step('PATCH A rejects providerTypeName replacement', async () =>
        patchDraft(request, draftId, headers, { providerTypeName: 'Invented Type' })
      );
      observations.patchName = {
        status: patchName.response.status(),
        body: patchName.body.json ?? patchName.body.text
      };
      expect(patchName.response.status(), patchName.body.text).toBe(400);
      expect(getApiError(patchName.body)).toBe(immutableTypeError);

      const afterName = await getDraft(request, draftId, headers);
      expect(afterName.response.status(), afterName.body.text).toBe(200);
      expect(afterName.draft?.fields.providerTypeName).toBe(originalTypeName);
      expect(afterName.draft?.fields.providerTypeId).toBe(originalTypeId);

      const patchId = await test.step('PATCH B rejects providerTypeId replacement', async () =>
        patchDraft(request, draftId, headers, { providerTypeId: 999999 })
      );
      observations.patchId = {
        status: patchId.response.status(),
        body: patchId.body.json ?? patchId.body.text
      };
      expect(patchId.response.status(), patchId.body.text).toBe(400);
      expect(getApiError(patchId.body)).toBe(immutableTypeError);

      const afterId = await getDraft(request, draftId, headers);
      expect(afterId.response.status(), afterId.body.text).toBe(200);
      expect(afterId.draft?.fields.providerTypeName).toBe(originalTypeName);
      expect(afterId.draft?.fields.providerTypeId).toBe(originalTypeId);

      const patchNotes = await test.step('PATCH C updates only providerNotes', async () =>
        patchDraft(request, draftId, headers, { providerNotes: allowedProviderNotes })
      );
      observations.patchNotes = {
        status: patchNotes.response.status(),
        body: patchNotes.body.json ?? patchNotes.body.text
      };
      expect(patchNotes.response.status(), patchNotes.body.text).toBe(200);

      const finalResult = await getDraft(request, draftId, headers);
      expect(finalResult.response.status(), finalResult.body.text).toBe(200);
      expect(finalResult.draft?.draftId).toBe(draftId);
      expect(finalResult.draft?.status).toBe('pending');
      expect(finalResult.draft?.fields).toEqual({
        ...initialResult.fields,
        providerNotes: allowedProviderNotes
      });
      expect(finalResult.draft?.fields.providerTypeName).toBe(originalTypeName);
      expect(finalResult.draft?.fields.providerTypeId).toBe(originalTypeId);

      const afterList = await listDrafts(request, headers);
      expect(afterList.response.status(), afterList.body.text).toBe(200);
      const draftIdsAfter = afterList.drafts.map((draft) => draft.draftId).sort((a, b) => a - b);
      expect(draftIdsAfter).toEqual(draftIdsBefore);
      observations.finalDraft = finalResult.draft;
      observations.draftIdsBefore = draftIdsBefore;
      observations.draftIdsAfter = draftIdsAfter;
    } finally {
      const current = await getDraft(request, draftId, headers);
      if (current.draft && ['pending', 'failed'].includes(current.draft.status)) {
        const rejectResponse = await request.post(`${getDraftUrl(draftId)}/reject`, { headers });
        const rejectBody = await readResponseBody(rejectResponse);
        observations.cleanup = {
          status: rejectResponse.status(),
          body: rejectBody.json ?? rejectBody.text
        };
        expect.soft(rejectResponse.status(), rejectBody.text).toBe(200);
      } else {
        observations.cleanup = {
          skipped: true,
          status: current.draft?.status ?? `GET ${current.response.status()}`
        };
      }

      await testInfo.attach('lpn-04-api-observations', {
        body: JSON.stringify(observations, null, 2),
        contentType: 'application/json'
      });
    }
  });

  test('LPN-09 missing attached DesktopApp is not reported as a sign-in error', async ({
    request
  }, testInfo) => {
    const role = getAuthRole('LPN09_AUTH_ROLE');
    const accessToken = await getAccessToken(request, role, 'LPN09_ACCESS_TOKEN');
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };
    const providerName = `QA Provider 20260831 NOCLIENT ${Date.now()}`;
    const question =
      `/logbook-create Add ${providerName} at 107 QA Relay Road, Valletta, Malta. ` +
      'Draft it for review only and do not save it.';
    const chatRepository = new ChatRepository(request, apiBaseUrl).withBearerToken(
      accessToken
    );

    const chatResponse = await test.step(
      'Send the provider request without a DesktopApp relay stream',
      async () =>
        chatRepository.sendChatRaw({
          query: question,
          model: process.env.LPN09_CHAT_MODEL ?? 'auto',
          includeAnswerLog: true
        })
    );
    const parsed = await chatRepository.parseChatResponse(chatResponse);

    const assistantMessageId = parsed.body?.assistantMessageId;
    const messageDrafts =
      typeof assistantMessageId === 'number'
        ? await listDrafts(request, headers, assistantMessageId)
        : null;

    await testInfo.attach('lpn-09-api-observations', {
      body: JSON.stringify(
        {
          role,
          question,
          chatStatus: chatResponse.status(),
          parseErrors: parsed.errors,
          chatResponse: parsed.body,
          messageDraftStatus: messageDrafts?.response.status() ?? null,
          messageDrafts: messageDrafts?.drafts ?? null
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(chatResponse.status()).toBe(200);
    expect(parsed.errors, parsed.errors.join('\n')).toHaveLength(0);
    expect(parsed.body).not.toBeNull();
    expect(parsed.body?.answer).toEqual(expect.any(String));
    expect(parsed.body?.answer.trim()).not.toBe('');
    expect(assistantMessageId).toEqual(expect.any(Number));
    expect(messageDrafts).not.toBeNull();
    expect(messageDrafts?.response.status(), messageDrafts?.body.text).toBe(200);
    expect(messageDrafts?.drafts).toEqual([]);

    const answer = parsed.body!.answer;
    expect(answer).toMatch(/(desktop app|desktop client|relay client)/i);
    expect(answer).toMatch(
      /(duplicate|catalog).{0,100}(could not|couldn't|did not|didn't|unable|failed|not run)|(could not|couldn't|did not|didn't|unable|failed).{0,100}(duplicate|catalog)/i
    );
    expect(answer).toMatch(
      /(no|not|none|without|missing|unavailable).{0,100}(desktop|relay)|(desktop|relay).{0,100}(no|not|none|without|missing|unavailable|attach)/i
    );
    expect(answer).toMatch(/confirmNew|confirm.{0,100}(new|genuinely different)/i);
    expect(answer).toMatch(
      /(run|use|open|continue|start).{0,80}desktop|desktop.{0,80}(run|use|open|continue|start)/i
    );
    expect(answer).not.toMatch(/\b(sign in|signed in|signed out|log in|logged in|logged out)\b/i);
    expect(answer).not.toMatch(/WorldCentral could not be reached/i);
    expect(answer).not.toMatch(
      /(provider|venue).{0,60}(is not|isn't|was not|wasn't).{0,30}(catalog|WorldCentral)/i
    );
    expect(findUnsupportedRetryAdvice(answer)).toEqual([]);
  });
});
