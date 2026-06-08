import { APIRequestContext } from '@playwright/test';
import { ExpectedAnswerCase } from '../repositories/TestCaseRepository';
import { LmStudioRepository } from '../repositories/LmStudioRepository';
import {
  LmStudioAnswerJudge,
  LmStudioJudgeResult,
  LmStudioVerdict
} from '../validators/LmStudioAnswerJudge';
import { CpsLmStudioConfig } from './CpsChatQualityEnvironmentService';
import { TestInfoAttachmentService } from './TestInfoAttachmentService';

export interface ExpectedAnswerLmStudioValidationResult {
  errors: string[];
  verdict: LmStudioVerdict | 'not-run';
  reason: string;
}

export class ExpectedAnswerLmStudioValidationService {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: CpsLmStudioConfig,
    private readonly attachmentService: TestInfoAttachmentService
  ) {}

  public async validate(
    testCase: ExpectedAnswerCase,
    actualAnswer: string
  ): Promise<ExpectedAnswerLmStudioValidationResult> {
    console.info('--- LM Studio expected-answer validation');
    console.info(`LM Studio enabled: ${this.config.enabled}`);

    if (!this.config.enabled) {
      const reason = 'LM Studio expected-answer validation requires LM_STUDIO_ENABLED=true.';
      console.error(reason);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.caseId}-disabled`,
        reason
      );
      return {
        errors: [reason],
        verdict: 'not-run',
        reason
      };
    }

    if (!actualAnswer.trim()) {
      return {
        errors: ['Chat response did not contain a non-empty answer.'],
        verdict: 'not-run',
        reason: 'LM Studio validation was not run because actual answer is empty.'
      };
    }

    console.info(`LM Studio base URL: ${this.config.baseUrl}`);
    console.info(`LM Studio model: ${this.config.model}`);
    console.info(`LM Studio timeout: ${this.config.timeoutMs} ms`);
    console.info(`AI judge precision: ${this.config.expectedResultJudgePrecision}`);
    await this.attachmentService.attachText(
      `lm-studio-${testCase.caseId}-input-summary`,
      [
        `case: ${testCase.caseId} - ${testCase.title}`,
        testCase.source ? `source: ${testCase.source}` : undefined,
        `question: ${testCase.question}`,
        '',
        'expectedResult:',
        testCase.expectedResult,
        '',
        'actualAnswer:',
        actualAnswer
      ]
        .filter((line): line is string => line !== undefined)
        .join('\n')
    );

    try {
      const result = await this.createJudge().judgeExpectedResultAnswer({
        caseId: testCase.caseId,
        question: testCase.question,
        expectedResult: testCase.expectedResult,
        actualAnswer
      });

      console.info(`LM Studio verdict: ${result.verdict}`);
      console.info(`LM Studio reason: ${result.reason}`);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.caseId}-verdict`,
        this.formatLmStudioResult(result)
      );

      if (result.verdict === 'correct') {
        return {
          errors: [],
          verdict: result.verdict,
          reason: result.reason
        };
      }

      return {
        errors: [`LM Studio verdict: incorrect. Reason: ${result.reason}`],
        verdict: result.verdict,
        reason: result.reason
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      console.warn(`LM Studio expected-answer validation failed: ${reason}`);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.caseId}-unavailable`,
        `LM Studio expected-answer validation failed.\nReason: ${reason}`
      );

      return {
        errors: [`LM Studio validation failed: ${reason}`],
        verdict: 'not-run',
        reason
      };
    }
  }

  private createJudge(): LmStudioAnswerJudge {
    return new LmStudioAnswerJudge(
      new LmStudioRepository(
        this.request,
        this.config.baseUrl,
        this.config.model,
        this.config.timeoutMs
      ),
      {
        expectedResultJudgePrecision: this.config.expectedResultJudgePrecision
      }
    );
  }

  private formatLmStudioResult(result: LmStudioJudgeResult): string {
    return [
      `verdict: ${result.verdict}`,
      `reason: ${result.reason}`,
      result.model ? `model: ${result.model}` : undefined,
      '',
      'rawContent:',
      result.rawContent
    ]
      .filter((line): line is string => line !== undefined)
      .join('\n');
  }
}
