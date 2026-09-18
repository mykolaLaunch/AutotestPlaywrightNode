import path from 'path';
import { test, expect } from '../testLogger';
import { TestCaseRepository } from '../../src/testing/repositories/TestCaseRepository';
import {
  UniversalAnswerQualityEnvironmentService,
  UniversalAnswerQualityTarget
} from '../../src/testing/services/UniversalAnswerQualityEnvironmentService';
import { UniversalAnswerQualityPresentationLogService } from '../../src/testing/services/UniversalAnswerQualityPresentationLogService';
import {
  UniversalAnswerQualityRunResult,
  UniversalAnswerQualityRunService
} from '../../src/testing/services/UniversalAnswerQualityRunService';

// 'matanga' | 'cgpt' | 'external-ai-search';
const ANSWER_TARGET: UniversalAnswerQualityTarget = 'cgpt';
const CASE_FILE_PATH = 'testCases/fukuoka-ai-search-cases.json';
//const CASE_FILE_PATH = 'testCases/person-ai-search-cases.json';
// const CASE_FILE_PATH = 'testCases/victoria-british-columbia-ai-search-cases.json';
// const CASE_FILE_PATH = 'testCases/astoria-riverfront-wc-cases2.json';
const ANSWER_QUALITY_LOG_DIR = path.resolve(process.cwd(), 'Results', 'fukuoka_08_31');
// const ANSWER_QUALITY_LOG_DIR = path.resolve(process.cwd(), 'Results', 'universalAnswerQuality');

const config = new UniversalAnswerQualityEnvironmentService().load(ANSWER_TARGET);
const cases = new TestCaseRepository().getEurekaAiSearchCases(CASE_FILE_PATH);
const presentationLogService = new UniversalAnswerQualityPresentationLogService(
  ANSWER_QUALITY_LOG_DIR,
  ANSWER_TARGET
);
const runService = new UniversalAnswerQualityRunService(config, presentationLogService);
const caseResults: UniversalAnswerQualityRunResult[] = [];
let suiteStartedAtMs: number | undefined;
let totalTestDurationMs = 0;

const formatDuration = (durationMs: number) => `${(durationMs / 1_000).toFixed(2)} s`;

test.describe('Universal answer quality', {
  tag: ['@answer-quality', '@lm-studio']
}, () => {
  test.beforeAll(() => {
    suiteStartedAtMs = Date.now();
  });

  test.afterEach(({}, testInfo) => {
    totalTestDurationMs += testInfo.duration;
    console.info(
      `Universal answer quality test duration: ${testInfo.title} - ${formatDuration(testInfo.duration)}`
    );
  });

  test.afterAll(() => {
    const suiteDurationMs = suiteStartedAtMs === undefined ? 0 : Date.now() - suiteStartedAtMs;

    console.info(`Universal answer quality total test duration: ${formatDuration(totalTestDurationMs)}`);
    console.info(`Universal answer quality total suite duration: ${formatDuration(suiteDurationMs)}`);
  });
  for (const tc of cases) {
    test(`${config.targetDisplayName} ${tc.caseId} - ${tc.question}`, async ({
      request
    }, testInfo) => {
      const result = await test.step('Run universal answer quality case', async () =>
        runService.runCase({
          request,
          testInfo,
          testCase: tc
        })
      );

      caseResults.push(result);
    });
  }

  test('Universal answer quality summary verdict', async () => {
    const failedResults = caseResults.filter((result) => result.finalErrors.length > 0);
    const validationIssueResults = caseResults.filter(
      (result) => result.finalVerdict === 'Validation issue'
    );
    const errors = [
      ...(caseResults.length === 0 ? ['No answer quality cases ran or recorded results.'] : []),
      ...failedResults.map((result) =>
        [
          `${result.caseId}: ${result.finalVerdict}`,
          ...result.finalErrors.map((error) => `  - ${error}`)
        ].join('\n')
      )
    ];

    console.info(`Universal answer quality executed cases: ${caseResults.length}/${cases.length}`);
    console.info(`Universal answer quality failed cases: ${failedResults.length}`);
    console.info(
      `Universal answer quality validation issues: ${validationIssueResults.length}` +
        (validationIssueResults.length > 0
          ? ` (${validationIssueResults.map((result) => result.caseId).join(', ')})`
          : '')
    );
    console.info(`Universal answer quality log file: ${presentationLogService.getFilePath()}`);

    expect(errors, errors.join('\n')).toHaveLength(0);
  });
});
