import path from 'node:path';
import { promises as fs } from 'node:fs';
import { request as apiRequest, type APIRequestContext } from '@playwright/test';
import { test } from '../testLogger';
import type { AuthRole } from '../../src/api/models/auth';
import type { ChatAnswerLog, ChatTokenComponentUsage, ChatTokenUsage } from '../../src/api/models/chat';
import { ChatRepository } from '../../src/api/repositories/ChatRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import {
  DesktopChatTarget,
  WindowsDesktopChatClient
} from '../../src/testing/desktop/WindowsDesktopChatClient';
import { TestCaseRepository } from '../../src/testing/repositories/TestCaseRepository';
import {
  ChatTimingBenchmarkLogService,
  ChatTimingCaseResult,
  ChatTimingMeasurement
} from '../../src/testing/services/ChatTimingBenchmarkLogService';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';

const CASE_FILE_PATH = 'testCases/compare-with-c-ai-search-cases.json';
const CASE_COUNT = 30;
const MATANGA_MODEL = 'anthropic/claude-haiku-4-5-20251001';
const MATANGA_ANSWERLOG_MODEL = 'anthropic/claude-sonnet-5';
const CONNECTOR_MENTIONS =
  '[@Slack](plugin://slack@openai-curated-remote) [@Google Drive](plugin://google-drive@openai-curated-remote) [@Gmail](plugin://gmail@openai-curated-remote)';
const DESKTOP_TARGETS: DesktopChatTarget[] = [
  { displayName: 'ChatGPT', processName: 'ChatGPT' },
  { displayName: 'Claude', processName: 'claude' }
];
const LOG_DIR = path.resolve(process.cwd(), 'Results', 'compareWithC');
const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

loadEnvOnce();
const allCases = new TestCaseRepository().getEurekaAiSearchCases(CASE_FILE_PATH);
if (
  !Number.isInteger(CASE_COUNT) ||
  CASE_COUNT < 1 ||
  CASE_COUNT > allCases.length ||
  new Set(allCases.map((testCase) => testCase.caseId)).size !== allCases.length ||
  allCases.some((testCase) => !testCase.question?.trim() || !testCase.expectedResult?.trim())
) {
  throw new Error(
    `Invalid compare-with-C fixture or CASE_COUNT=${CASE_COUNT}; found ${allCases.length} cases.`
  );
}
const cases = allCases.slice(0, CASE_COUNT);

async function timeMatanga(
  request: APIRequestContext,
  tokenProvider: AuthTokenProvider,
  question: string
): Promise<ChatTimingMeasurement> {
  const role = (process.env.CHAT_AUTH_ROLE ?? 'admin') as AuthRole;
  const token = await tokenProvider.getToken(role);
  const repository = new ChatRepository(
    request,
    process.env.API_BASE_URL ?? 'https://localhost:5199'
  ).withBearerToken(token.accessToken);

  const startedAtUtc = new Date().toISOString();
  const startedAtMs = performance.now();
  const response = await repository.sendChatRaw({
    query: question,
    model: MATANGA_MODEL,
    includeAnswerLog: true
  });
  if (response.status() < 200 || response.status() >= 300) {
    throw new Error(`Matanga POST /chat returned HTTP ${response.status()}.`);
  }
  const parsed = await repository.parseChatResponse(response);
  const responseMs = Math.round(performance.now() - startedAtMs);
  const completedAtUtc = new Date().toISOString();

  if (parsed.errors.length > 0) {
    throw new Error(`Matanga response parse failed: ${parsed.errors.join('; ')}`);
  }
  if (!parsed.body?.answer?.trim()) {
    throw new Error('Matanga returned an empty answer.');
  }

  return {
    target: 'Matanga',
    transport: 'api',
    startedAtUtc,
    completedAtUtc,
    responseMs
  };
}

test.describe('Compare with C response timing', { tag: ['@desktop-ui', '@benchmark'] }, () => {
  test.describe.configure({ mode: 'serial' });
  test.skip(process.platform !== 'win32', 'Desktop chat automation requires Windows.');
  test.skip(Boolean(process.env.CI), 'The benchmark requires prepared local desktop chats.');

  const desktopClient = new WindowsDesktopChatClient();
  const logs = new ChatTimingBenchmarkLogService(LOG_DIR);
  let request: APIRequestContext;
  let tokenProvider: AuthTokenProvider;
  let setupError: string | undefined;

  test.beforeAll(async () => {
    try {
      request = await apiRequest.newContext({
        ignoreHTTPSErrors: true,
        timeout: 600_000
      });
      tokenProvider = new AuthTokenProvider(request);
    } catch (error) {
      setupError = errorMessage(error);
    }
  });

  test.afterAll(async ({}, testInfo) => {
    try {
      await logs.writeSummary(cases.length);
      console.info(`[chat-timing] Case log: ${logs.getCaseLogPath()}`);
      console.info(`[chat-timing] Summary: ${logs.getSummaryPath()}`);
      await testInfo.attach('chat-timing-summary', {
        path: logs.getSummaryPath(),
        contentType: 'text/markdown'
      });
    } finally {
      if (request) {
        await request.dispose();
      }
    }
  });

  for (const [index, testCase] of cases.entries()) {
    test(`BENCH-${testCase.caseId}: ${testCase.question}`, async ({}, testInfo) => {
      test.setTimeout(3 * 600_000 + 120_000);

      const result: ChatTimingCaseResult = {
        caseId: testCase.caseId,
        question: testCase.question,
        expectedResult: testCase.expectedResult,
        timings: []
      };
      let desktopAttempted = false;

      try {
        await test.step('Matanga API', async () => {
          try {
            if (setupError) {
              throw new Error(`Matanga setup failed: ${setupError}`);
            }
            result.timings.push(await timeMatanga(request, tokenProvider, testCase.question));
          } catch (error) {
            result.error = `Matanga: ${errorMessage(error)}`;
          }
        });

        for (const target of result.error ? [] : DESKTOP_TARGETS) {
          await test.step(`${target.displayName} Desktop`, async () => {
            try {
              desktopAttempted = true;
              const question =
                target.processName.toLowerCase() === 'chatgpt'
                  ? `${CONNECTOR_MENTIONS} ${testCase.question}`
                  : testCase.question;
              const response = await desktopClient.submitQuestionAndWait(target, question);
              if (
                !response.inserted ||
                !response.verified ||
                !response.submitted ||
                !response.generationObserved ||
                response.completionStrategy !== 'uia-stop-disappearance-stability' ||
                typeof response.responseMs !== 'number' ||
                response.responseMs <= 0 ||
                !response.startedAtUtc ||
                !response.completedAtUtc
              ) {
                throw new Error('Desktop helper returned an incomplete timing result.');
              }
              result.timings.push({
                target: target.displayName as 'ChatGPT' | 'Claude',
                transport: 'desktop-ui',
                startedAtUtc: response.startedAtUtc,
                completedAtUtc: response.completedAtUtc,
                responseMs: response.responseMs
              });
            } catch (error) {
              result.error = `${target.displayName}: ${errorMessage(error)}`;
            }
          });
          if (result.error) {
            break;
          }
        }
      } catch (error) {
        result.error = result.error ?? errorMessage(error);
      } finally {
        if (index < cases.length - 1 && desktopAttempted) {
          for (const target of DESKTOP_TARGETS) {
            await test.step(`Open a new ${target.displayName} chat`, async () => {
              try {
                const newChat = await desktopClient.openNewChat(target);
                if (
                  newChat.processName.toLowerCase() !== target.processName.toLowerCase() ||
                  !newChat.newChatOpened
                ) {
                  throw new Error('Desktop helper did not confirm a new chat.');
                }
              } catch (error) {
                const resetError = `${target.displayName} new chat: ${errorMessage(error)}`;
                result.error = result.error ? `${result.error}; ${resetError}` : resetError;
              }
            });
          }
        }
        await logs.appendCase(result);
        await testInfo.attach(`${testCase.caseId}-timings`, {
          body: JSON.stringify(result, null, 2),
          contentType: 'application/json'
        });
        console.info(
          `[chat-timing] ${testCase.caseId}: ${result.timings
            .map((timing) => `${timing.target} ${(timing.responseMs / 1000).toFixed(2)} s`)
            .join(', ')}${result.error ? ` | ERROR: ${result.error}` : ''}`
        );
      }
    });
  }
});

type AnswerLogTiming = NonNullable<ChatAnswerLog['timing']>;

type MatangaAnswerLogCase = {
  caseId: string;
  question: string;
  expectedResult: string;
  modelRequested: string;
  modelSelected?: string | null;
  componentConfig?: ChatAnswerLog['config'];
  httpStatus?: number;
  requestMs?: number;
  timing?: AnswerLogTiming;
  tokenUsage?: ChatTokenUsage;
  error?: string;
};

const TOKEN_COMPONENTS = [
  'categorizer', 'planner', 'agents', 'answer', 'action', 'fanOut', 'fanOutRetry'
] as const;

const showMetric = (value: number | null | undefined): string =>
  value == null ? '—' : String(value);

function metricRow(
  label: string,
  results: MatangaAnswerLogCase[],
  getValue: (result: MatangaAnswerLogCase) => number | null | undefined
): string {
  const values = results
    .map(getValue)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    .sort((left, right) => left - right);
  if (values.length === 0) {
    return `| ${label} | 0 | — | — | — | — | — | — |`;
  }
  const sum = values.reduce((total, value) => total + value, 0);
  const middle = Math.floor(values.length / 2);
  const median = values.length % 2 === 0
    ? (values[middle - 1] + values[middle]) / 2
    : values[middle];
  const p90 = values[Math.ceil(values.length * 0.9) - 1];
  return `| ${label} | ${values.length} | ${sum} | ${(sum / values.length).toFixed(1)} | ${median.toFixed(1)} | ${p90} | ${values[0]} | ${values[values.length - 1]} |`;
}

function buildMatangaAnswerLogSummary(
  results: MatangaAnswerLogCase[],
  requestedCases: number,
  model: string,
  caseLogPath: string
): string {
  const complete = results.filter((result) =>
    !result.error && result.timing && result.tokenUsage
  );
  const timingFields = [
    ['API request', (result: MatangaAnswerLogCase) => result.requestMs],
    ['Answer log total', (result: MatangaAnswerLogCase) => result.timing?.totalMs],
    ['Plan', (result: MatangaAnswerLogCase) => result.timing?.planMs],
    ['Search', (result: MatangaAnswerLogCase) => result.timing?.searchMs],
    ['Retrieval total', (result: MatangaAnswerLogCase) => result.timing?.retrievalTotalMs],
    ['LLM', (result: MatangaAnswerLogCase) => result.timing?.llmMs],
    ['LLM first token', (result: MatangaAnswerLogCase) => result.timing?.llmFirstTokenMs]
  ] as const;
  const tokenFields = [
    ['Uncached input', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalInputTokens],
    ['Cache creation input', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalCacheCreationInputTokens],
    ['Cache read input', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalCacheReadInputTokens],
    ['Output', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalOutputTokens],
    ['Total tokens', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalTokens],
    ['Reasoning', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalReasoningTokens],
    ['Web search requests', (result: MatangaAnswerLogCase) => result.tokenUsage?.totalWebSearchRequests]
  ] as const;
  const sumComponent = (
    component: typeof TOKEN_COMPONENTS[number],
    field: keyof ChatTokenComponentUsage
  ): number => complete.reduce(
    (total, result) => total + (result.tokenUsage?.[component]?.[field] ?? 0), 0
  );
  const componentRows = TOKEN_COMPONENTS.map((component) => {
    const count = complete.filter((result) => result.tokenUsage?.[component] != null).length;
    return `| ${component} | ${count} | ${sumComponent(component, 'inputTokens')} | ${sumComponent(component, 'cacheCreationInputTokens')} | ${sumComponent(component, 'cacheReadInputTokens')} | ${sumComponent(component, 'outputTokens')} | ${sumComponent(component, 'totalTokens')} | ${sumComponent(component, 'reasoningTokens')} | ${sumComponent(component, 'webSearchRequests')} |`;
  });
  const caseRows = results.map((result) =>
    `| ${result.caseId} | ${showMetric(result.httpStatus)} | ${result.modelSelected ?? '—'} | ${result.componentConfig?.answer?.model ?? '—'} | ${showMetric(result.requestMs)} | ${showMetric(result.timing?.totalMs)} | ${showMetric(result.timing?.planMs)} | ${showMetric(result.timing?.searchMs)} | ${showMetric(result.timing?.retrievalTotalMs)} | ${showMetric(result.timing?.llmMs)} | ${showMetric(result.timing?.llmFirstTokenMs)} | ${showMetric(result.tokenUsage?.totalInputTokens)} | ${showMetric(result.tokenUsage?.totalCacheCreationInputTokens)} | ${showMetric(result.tokenUsage?.totalCacheReadInputTokens)} | ${showMetric(result.tokenUsage?.totalOutputTokens)} | ${showMetric(result.tokenUsage?.totalTokens)} | ${result.error ? 'Error' : 'Completed'} |`
  );
  return [
    '# Matanga answer log benchmark',
    '',
    `Requested model: ${model}`,
    `Requested cases: ${requestedCases}`,
    `Logged cases: ${results.length}`,
    `Completed cases: ${complete.length}`,
    `Cases with errors: ${results.filter((result) => Boolean(result.error)).length}`,
    `Run status: ${results.length < requestedCases ? 'Stopped early' : complete.length < requestedCases ? 'Completed with errors' : 'Completed'}`,
    `Case log: ${caseLogPath}`,
    '',
    'API request time includes transport and response parsing. Answer log times come from the server and should not be added together: search and retrieval may overlap.',
    'Uncached input, cache creation input, and cache read input are separate. Use the server-provided totalTokens; reasoning tokens are already included in output tokens.',
    '',
    '## Timing statistics (ms; completed cases)',
    '',
    '| Metric | Count | Sum | Mean | Median | P90 | Min | Max |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...timingFields.map(([label, getValue]) => metricRow(label, complete, getValue)),
    '',
    '## Token statistics (completed cases)',
    '',
    '| Metric | Count | Sum | Mean | Median | P90 | Min | Max |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...tokenFields.map(([label, getValue]) => metricRow(label, complete, getValue)),
    '',
    '## Tokens by component (completed cases)',
    '',
    '| Component | Count | Uncached input | Cache creation | Cache read | Output | Total | Reasoning | Web searches |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...componentRows,
    '',
    '## Per case',
    '',
    '| Case | HTTP | Selected model | Answer model | API ms | Total ms | Plan ms | Search ms | Retrieval ms | LLM ms | First token ms | Input | Cache creation | Cache read | Output | Total tokens | Status |',
    '|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|',
    ...caseRows,
    '',
    'Error details and the full component breakdown for each case are in the JSONL log.',
    ''
  ].join('\n');
}

test.describe('Matanga answer log timing and token usage', { tag: ['@api-only', '@matanga-answerlog'] }, () => {
  test.describe.configure({ mode: 'serial' });

  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const caseLogPath = path.join(LOG_DIR, `matanga-answerlog-${runId}-cases.jsonl`);
  const summaryPath = path.join(LOG_DIR, `matanga-answerlog-${runId}-summary.md`);
  const results: MatangaAnswerLogCase[] = [];
  let request: APIRequestContext;
  let tokenProvider: AuthTokenProvider;
  let setupError: string | undefined;

  test.beforeAll(async () => {
    try {
      request = await apiRequest.newContext({ ignoreHTTPSErrors: true, timeout: 600_000 });
      tokenProvider = new AuthTokenProvider(request);
      await fs.mkdir(LOG_DIR, { recursive: true });
    } catch (error) {
      setupError = errorMessage(error);
    }
  });

  test.afterAll(async ({}, testInfo) => {
    try {
      const summary = buildMatangaAnswerLogSummary(
        results, cases.length, MATANGA_ANSWERLOG_MODEL, caseLogPath
      );
      await fs.mkdir(LOG_DIR, { recursive: true });
      await fs.writeFile(summaryPath, summary, 'utf8');
      console.info(`[matanga-answerlog] Case log: ${caseLogPath}`);
      console.info(`[matanga-answerlog] Summary: ${summaryPath}`);
      await testInfo.attach('matanga-answerlog-summary', {
        path: summaryPath,
        contentType: 'text/markdown'
      });
    } finally {
      if (request) {
        await request.dispose();
      }
    }
  });

  for (const testCase of cases) {
    test(`MATANGA-LOG-${testCase.caseId}: ${testCase.question}`, async ({}, testInfo) => {
      test.setTimeout(650_000);
      const result: MatangaAnswerLogCase = {
        caseId: testCase.caseId,
        question: testCase.question,
        expectedResult: testCase.expectedResult,
        modelRequested: MATANGA_ANSWERLOG_MODEL
      };

      await test.step('Matanga POST /chat with answer log', async () => {
        try {
          if (setupError) {
            throw new Error(`Matanga setup failed: ${setupError}`);
          }
          const role = (process.env.CHAT_AUTH_ROLE ?? 'admin') as AuthRole;
          const token = await tokenProvider.getToken(role);
          const repository = new ChatRepository(
            request, process.env.API_BASE_URL ?? 'https://localhost:5199'
          ).withBearerToken(token.accessToken);

          const startedAtMs = performance.now();
          try {
            const response = await repository.sendChatRaw({
              query: testCase.question,
              model: MATANGA_ANSWERLOG_MODEL,
              includeAnswerLog: true
            });
            result.httpStatus = response.status();
            if (!response.ok()) {
              throw new Error(`POST /chat returned HTTP ${response.status()}.`);
            }
            const parsed = await repository.parseChatResponse(response);
            if (parsed.errors.length > 0 || !parsed.body) {
              throw new Error(`Response parsing failed: ${parsed.errors.join('; ') || 'empty body'}`);
            }
            result.timing = parsed.body.answerLog?.timing;
            result.tokenUsage = parsed.body.answerLog?.tokenUsage;
            result.modelSelected = parsed.body.answerLog?.modelSelection?.modelSelected;
            result.componentConfig = parsed.body.answerLog?.config;
            if (!parsed.body.answer?.trim()) {
              throw new Error('Matanga returned an empty answer.');
            }
            if (!result.timing || !result.tokenUsage) {
              throw new Error('The response has no answerLog.timing or answerLog.tokenUsage.');
            }
            const selected = result.modelSelected?.toLowerCase();
            const requested = MATANGA_ANSWERLOG_MODEL.toLowerCase();
            if (!selected || (selected !== requested && selected !== requested.split('/')[1])) {
              throw new Error(`Selected model '${result.modelSelected ?? '<missing>'}' differs from requested '${MATANGA_ANSWERLOG_MODEL}'.`);
            }
          } finally {
            result.requestMs = Math.round(performance.now() - startedAtMs);
          }
        } catch (error) {
          result.error = errorMessage(error);
        }
      });

      results.push(result);
      await fs.appendFile(caseLogPath, `${JSON.stringify(result)}\n`, 'utf8');
      await testInfo.attach(`${testCase.caseId}-answerlog-metrics`, {
        body: JSON.stringify(result, null, 2),
        contentType: 'application/json'
      });
      console.info(
        `[matanga-answerlog] ${testCase.caseId}: API ${showMetric(result.requestMs)} ms, server ${showMetric(result.timing?.totalMs)} ms, tokens ${showMetric(result.tokenUsage?.totalTokens)}${result.error ? ` | ERROR: ${result.error}` : ''}`
      );
    });
  }
});
