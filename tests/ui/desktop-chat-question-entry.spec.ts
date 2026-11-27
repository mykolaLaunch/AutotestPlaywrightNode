import { test, expect } from '../testLogger';
import type { APIRequestContext } from '@playwright/test';
import { AuthRole } from '../../src/api/models/auth';
import { ChatRepository } from '../../src/api/repositories/ChatRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import {
  DesktopChatTarget,
  DesktopChatWindowResult,
  WindowsDesktopChatClient
} from '../../src/testing/desktop/WindowsDesktopChatClient';

const CONNECTOR_MENTIONS =
  '[@Slack](plugin://slack@openai-curated-remote) [@Google Drive](plugin://google-drive@openai-curated-remote) [@Gmail](plugin://gmail@openai-curated-remote)';

const QUESTION =
  'Search Gmail, Google Drive, and Slack and create Daniel Cooper’s latest Berlin itinerary for October 13 and October 16, including his conference presentation, client meeting, transportation, and return flight. Use the most recent information if any details conflict between the sources.';
const MATANGA_MODEL = 'anthropic/claude-haiku-4-5-20251001';

const TARGETS: DesktopChatTarget[] = [
  {
    displayName: 'ChatGPT',
    processName: 'ChatGPT'
  },
  {
    displayName: 'Claude',
    processName: 'claude'
  }
];

const getQuestionForTarget = (target: DesktopChatTarget): string =>
  target.processName.toLowerCase() === 'chatgpt'
    ? `${CONNECTOR_MENTIONS} ${QUESTION}`
    : QUESTION;

type ChatTimingResult = {
  displayName: string;
  transport: 'api' | 'desktop-ui';
  startedAtUtc: string;
  completedAtUtc: string;
  responseMs: number;
};

type MatangaApiResult = ChatTimingResult & {
  transport: 'api';
  responseStatus: number;
  sessionId: number;
  answerLength: number;
};

const runMatangaApiChat = async (request: APIRequestContext): Promise<MatangaApiResult> => {
  const tokenProvider = new AuthTokenProvider(request);
  const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
  const chatAuthRole = (process.env.CHAT_AUTH_ROLE ?? 'admin') as AuthRole;
  const roleToken = await tokenProvider.getToken(chatAuthRole);
  const chatRepository = new ChatRepository(request, apiBaseUrl).withBearerToken(
    roleToken.accessToken
  );

  const startedAtUtc = new Date().toISOString();
  const startedAtMs = performance.now();
  const response = await chatRepository.sendChatRaw({
    query: QUESTION,
    model: MATANGA_MODEL,
    includeAnswerLog: true
  });
  const parsed = await chatRepository.parseChatResponse(response);
  const responseMs = Math.round(performance.now() - startedAtMs);
  const completedAtUtc = new Date().toISOString();

  if (!response.ok()) {
    throw new Error(`Matanga POST /chat failed with HTTP ${response.status()}.`);
  }

  if (parsed.errors.length > 0 || parsed.body === null) {
    throw new Error(
      `Matanga POST /chat returned an invalid response: ${parsed.errors.join('; ') || 'empty body'}`
    );
  }

  return {
    displayName: 'Matanga',
    transport: 'api',
    startedAtUtc,
    completedAtUtc,
    responseMs,
    responseStatus: response.status(),
    sessionId: parsed.body.sessionId,
    answerLength: parsed.body.answer.trim().length
  };
};

test.describe('Matanga API and prepared desktop chats', { tag: ['@desktop-ui', '@smoke'] }, () => {
  test.describe.configure({ mode: 'serial' });

  test.skip(process.platform !== 'win32', 'Desktop chat automation requires Windows.');
  test.skip(Boolean(process.env.CI), 'Desktop chat automation is intended for prepared local runs only.');

  test('DUI-01 compares Matanga, ChatGPT, and Claude response times', async ({
    request
  }, testInfo) => {
    test.setTimeout(26 * 60_000);

    const client = new WindowsDesktopChatClient();
    const desktopResults: DesktopChatWindowResult[] = [];
    const timingResults: ChatTimingResult[] = [];

    const matangaResult = await test.step('Submit to Matanga API and wait for the response', () =>
      runMatangaApiChat(request)
    );

    expect(matangaResult.responseStatus).toBeGreaterThanOrEqual(200);
    expect(matangaResult.responseStatus).toBeLessThan(300);
    expect(matangaResult.answerLength).toBeGreaterThan(0);
    expect(matangaResult.responseMs).toBeGreaterThan(0);
    timingResults.push(matangaResult);

    for (const target of TARGETS) {
      const result = await test.step(`Submit to ${target.displayName} and wait for the response`, () =>
        client.submitQuestionAndWait(target, getQuestionForTarget(target))
      );

      desktopResults.push(result);
      expect(result.processName.toLowerCase()).toBe(target.processName.toLowerCase());
      expect(result.focusStrategy).toMatch(/^(uia|uia-tab|coordinate-fallback)$/);
      expect(result.inputStrategy).toMatch(/^(uia-value|clipboard-wsh-sendkeys)$/);
      expect(result.inserted).toBe(true);
      expect(result.verified).toBe(true);
      expect(result.submitted).toBe(true);
      expect(result.submitStrategy).toMatch(/^(uia-invoke|uia-coordinate|composer-coordinate)$/);
      expect(result.generationObserved).toBe(true);
      expect(result.completionStrategy).toBe('uia-stop-disappearance-stability');
      expect(result.startedAtUtc).toEqual(expect.any(String));
      expect(result.completedAtUtc).toEqual(expect.any(String));
      expect(result.responseMs).toEqual(expect.any(Number));
      expect(result.responseMs!).toBeGreaterThan(0);

      timingResults.push({
        displayName: target.displayName,
        transport: 'desktop-ui',
        startedAtUtc: result.startedAtUtc!,
        completedAtUtc: result.completedAtUtc!,
        responseMs: result.responseMs!
      });
    }

    await testInfo.attach('desktop-chat-window-results', {
      body: JSON.stringify(desktopResults, null, 2),
      contentType: 'application/json'
    });

    await testInfo.attach('chat-timing-results', {
      body: JSON.stringify(timingResults, null, 2),
      contentType: 'application/json'
    });

    for (const timing of timingResults) {
      console.info(
        `[chat-timing] ${timing.displayName}: ${(timing.responseMs / 1_000).toFixed(2)} s`
      );
    }

    expect(desktopResults.map((result) => result.processName.toLowerCase())).toEqual(
      TARGETS.map((target) => target.processName.toLowerCase())
    );
  });
});
