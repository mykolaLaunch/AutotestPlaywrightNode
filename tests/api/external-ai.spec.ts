import { test, expect } from '../testLogger';
import { ExternalAiSearchRepository } from '../../src/api/external/repositories/ExternalAiSearchRepository';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { LmStudioRepository } from '../../src/testing/repositories/LmStudioRepository';
import { LmStudioAnswerJudge, LmStudioVerdict } from '../../src/testing/validators/LmStudioAnswerJudge';
import type { LmStudioExpectedResultJudgePrecision } from '../../src/testing/validators/LmStudioAnswerJudge';
import { ExternalAiSearchResultValidator } from '../../src/testing/validators/ExternalAiSearchResultValidator';
import { ExternalAiPresentationLogService } from '../../src/testing/services/ExternalAiPresentationLogService';
import casesData from '../../testCases/eureka-ai-search-cases.json';

interface EurekaAiSearchCase {
  caseId: string;
  question: string;
  expectedResult: string;
  port: string;
  port_validation?: boolean;
}

loadEnvOnce();

const externalAiSearchBaseUrl =
  process.env.EXTERNAL_AI_SEARCH_BASE_URL ?? 'https://myworldnavigator.com';
const lmStudioBaseUrl = process.env.LM_STUDIO_BASE_URL ?? 'http://127.0.0.1:1234/v1';
const lmStudioModel = process.env.LM_STUDIO_MODEL ?? 'nvidia/nemotron-3-nano-4b';
// const lmStudioModel = process.env.LM_STUDIO_MODEL ?? 'google/gemma-4-e4b';
const lmStudioTimeoutMsRaw = Number.parseInt(process.env.LM_STUDIO_TIMEOUT_MS ?? '', 10);
const lmStudioTimeoutMs =
  Number.isFinite(lmStudioTimeoutMsRaw) && lmStudioTimeoutMsRaw > 0
    ? lmStudioTimeoutMsRaw
    : 60_000;
const aiJudgePrecision = parseAiJudgePrecision(
  process.env.AI_JUDGE_PRECESSION ?? process.env.AI_JUDGE_PRECISION
);
const cases = casesData as EurekaAiSearchCase[];
const searchResultValidator = new ExternalAiSearchResultValidator();
const presentationLogService = new ExternalAiPresentationLogService();

function parseAiJudgePrecision(
  value: string | undefined
): LmStudioExpectedResultJudgePrecision {
  if (!value) return 3;

  const parsed = Number.parseInt(value, 10);
  return parsed === 0 || parsed === 1 || parsed === 2 || parsed === 3 || parsed === 4
    ? parsed
    : 3;
}

test.describe('External AI Search API', { tag: ['@external-ai', '@api'] }, () => {
  test('manual research request for Eureka ship arrival question', async ({ request }) => {
    const repository = new ExternalAiSearchRepository(request, externalAiSearchBaseUrl);
    const question = 'When does the ship arrive in Eureka?';

    const searchResultsAnswer = await repository.getSearchResults({ question });
    const aiOverviewAnswer = await repository.getAiAnswer({ question });

    console.info('Search results endpoint answer:');
    console.info(JSON.stringify(searchResultsAnswer, null, 2));
    console.info('AI overview endpoint answer:');
    console.info(JSON.stringify(aiOverviewAnswer, null, 2));
  });
});

test.describe('External AI Search Eureka answer quality', { tag: ['@external-ai', '@lm-studio'] }, () => {
  for (const tc of cases) {
    test(`${tc.caseId} - ${tc.question}`, async ({ request }) => {
      const repository = new ExternalAiSearchRepository(request, externalAiSearchBaseUrl);
      const judge = new LmStudioAnswerJudge(
        new LmStudioRepository(request, lmStudioBaseUrl, lmStudioModel, lmStudioTimeoutMs),
        {
          expectedResultJudgePrecision: aiJudgePrecision
        }
      );
      const validationErrors: string[] = [];
      const expectedPort = typeof tc.port === 'string' ? tc.port.trim() : '';
      const shouldValidatePort = tc.port_validation !== false && expectedPort.length > 0;
      let lmStudioVerdict: LmStudioVerdict | 'not-run' = 'not-run';
      let lmStudioReason = 'LM Studio validation was not run.';

      console.info(`--- Test start: ${tc.caseId}`);
      console.info(`Question: ${tc.question}`);
      console.info(`Expected result: ${tc.expectedResult}`);
      console.info(`AI judge precision: ${aiJudgePrecision}`);
      console.info(`Port validation enabled: ${shouldValidatePort}`);

      const searchResultsAnswer = await repository.getSearchResults({ question: tc.question });
      const searchResultValidation = shouldValidatePort
        ? searchResultValidator.validatePorts(searchResultsAnswer, expectedPort)
        : null;
      if (searchResultValidation) {
        validationErrors.push(...searchResultValidation.errors);
      } else {
        console.info(`Search result port validation skipped for ${tc.caseId}.`);
      }

      const aiOverviewAnswer = await repository.getAiAnswer({ question: tc.question });
      const actualAnswer = aiOverviewAnswer.answer?.trim() ?? '';

      console.info('AI overview endpoint answer:');
      console.info(actualAnswer || JSON.stringify(aiOverviewAnswer, null, 2));
      if (searchResultValidation) {
        console.info(
          `Ports in search results: correct(${tc.port}/null): ${
            searchResultValidation.summary.correctPortCount +
            searchResultValidation.summary.nullPortCount
          }, incorrect (${
            searchResultValidation.summary.incorrectPortValues.join(', ') || 'none'
          }): ${searchResultValidation.summary.incorrectPortCount}`
        );
      }

      if (!actualAnswer) {
        validationErrors.push('AI overview response did not contain a non-empty answer.');
      }

      if (actualAnswer) {
        try {
          const lmStudioResult = await judge.judgeExpectedResultAnswer({
            caseId: tc.caseId,
            question: tc.question,
            expectedResult: tc.expectedResult,
            actualAnswer
          });

          lmStudioVerdict = lmStudioResult.verdict;
          lmStudioReason = lmStudioResult.reason;
        } catch (err) {
          lmStudioReason = err instanceof Error ? err.message : String(err);
          validationErrors.push(`LM Studio validation failed: ${lmStudioReason}`);
        }
      }

      console.info(`LM Studio verdict: ${lmStudioVerdict}`);
      console.info(`LM Studio reason: ${lmStudioReason}`);

      if (lmStudioVerdict !== 'correct') {
        validationErrors.push(`LM Studio verdict: ${lmStudioVerdict}. Reason: ${lmStudioReason}`);
      }

      const finalVerdict = presentationLogService.buildFinalVerdict(
        lmStudioVerdict,
        searchResultValidation?.errors ?? [],
        shouldValidatePort
      );
      console.info(`Final verdict: ${finalVerdict}`);

      await presentationLogService.appendCaseResult({
        caseId: tc.caseId,
        question: tc.question,
        expectedResult: tc.expectedResult,
        aiOverviewAnswer: actualAnswer,
        portValidationEnabled: shouldValidatePort,
        portSummary: searchResultValidation?.summary,
        searchResultErrors: searchResultValidation?.errors ?? [],
        lmStudioVerdict,
        lmStudioReason,
        finalVerdict
      });

      expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
      console.info(`--- Test end: ${tc.caseId}`);
    });
  }
});
