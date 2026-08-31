import { APIRequestContext, TestInfo } from '@playwright/test';
import { UniversalAnswerQualityRepository } from '../repositories/UniversalAnswerQualityRepository';
import {
  UniversalAnswerQualityConfig
} from './UniversalAnswerQualityEnvironmentService';
import {
  UniversalAnswerQualityFinalVerdict,
  UniversalAnswerQualityPresentationLogService
} from './UniversalAnswerQualityPresentationLogService';
import {
  UniversalAnswerQualityCase,
  UniversalAnswerQualityAnswerResult
} from '../repositories/UniversalAnswerQualityRepository';
import { TestInfoAttachmentService } from './TestInfoAttachmentService';
import { UniversalAnswerQualityValidator } from '../validators/UniversalAnswerQualityValidator';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';

export interface UniversalAnswerQualityRunResult {
  caseId: string;
  finalErrors: string[];
  finalVerdict: UniversalAnswerQualityFinalVerdict;
  logFilePath: string;
}

export interface UniversalAnswerQualityRunContext {
  request: APIRequestContext;
  testInfo: TestInfo;
  testCase: UniversalAnswerQualityCase;
}

export class UniversalAnswerQualityRunService {
  constructor(
    private readonly config: UniversalAnswerQualityConfig,
    private readonly presentationLogService: UniversalAnswerQualityPresentationLogService
  ) {}

  public async runCase(
    context: UniversalAnswerQualityRunContext
  ): Promise<UniversalAnswerQualityRunResult> {
    const { request, testInfo, testCase } = context;
    const attachmentService = new TestInfoAttachmentService(testInfo);
    const answerRepository = new UniversalAnswerQualityRepository(request, this.config);
    const validator = new UniversalAnswerQualityValidator(
      request,
      this.config.lmStudio,
      attachmentService
    );
    const finalErrors: string[] = [];
    let answerResult: UniversalAnswerQualityAnswerResult | null = null;
    let lmStudioVerdict: LmStudioVerdict | 'not-run' | 'validation-issue' = 'not-run';
    let lmStudioReason = 'LM Studio validation was not run.';

    console.info(`--- Test start: ${testCase.caseId}`);
    console.info(`Target: ${this.config.targetDisplayName} (${this.config.target})`);
    console.info(`Question: ${testCase.question}`);
    console.info(`Expected result: ${testCase.expectedResult}`);

    try {
      answerResult = await answerRepository.getAnswer(testCase);
      finalErrors.push(...answerResult.errors);

      console.info('--- Response received');
      console.info(`Sent question: ${answerResult.sentQuestion}`);
      if (answerResult.authRole) {
        console.info(`Auth role: ${answerResult.authRole}`);
      }
      if (answerResult.responseStatus) {
        console.info(`Response status: ${answerResult.responseStatus}`);
      }
      console.info(`Answer: ${answerResult.answer}`);

      await attachmentService.attachText(
        `${testCase.caseId}-response-body`,
        JSON.stringify(answerResult.responseBody, null, 2)
      );

      const lmStudioResult = await validator.validate(testCase, answerResult.answer);
      lmStudioVerdict = lmStudioResult.verdict;
      lmStudioReason = lmStudioResult.reason;
      finalErrors.push(...lmStudioResult.errors);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.error(`Universal answer quality case failed before final assertion: ${reason}`);
      finalErrors.push(reason);
    }

    const finalVerdict = this.presentationLogService.buildFinalVerdict(
      finalErrors,
      lmStudioVerdict
    );
    await this.presentationLogService.appendCaseResult({
      testCase,
      target: this.config.target,
      targetDisplayName: this.config.targetDisplayName,
      answerResult,
      lmStudioVerdict,
      lmStudioReason,
      finalErrors,
      finalVerdict
    });

    await attachmentService.attachText(
      `${testCase.caseId}-run-log-path`,
      this.presentationLogService.getFilePath()
    );

    if (finalErrors.length > 0) {
      await attachmentService.attachText(
        `${testCase.caseId}-validation-errors`,
        finalErrors.map((error) => `- ${error}`).join('\n')
      );
    }

    console.info(`Final verdict: ${finalVerdict}`);
    console.info(`Log file: ${this.presentationLogService.getFilePath()}`);
    console.info(`--- Test end: ${testCase.caseId}`);

    return {
      caseId: testCase.caseId,
      finalErrors,
      finalVerdict,
      logFilePath: this.presentationLogService.getFilePath()
    };
  }
}
