import { APIRequestContext } from '@playwright/test';
import { EurekaAiSearchCase } from '../repositories/TestCaseRepository';
import { LmStudioRepository } from '../repositories/LmStudioRepository';
import {
  LmStudioAnswerJudge,
  LmStudioJudgeResult,
  LmStudioVerdict
} from '../validators/LmStudioAnswerJudge';
import { TestInfoAttachmentService } from './TestInfoAttachmentService';
import { CgptEurekaLmStudioConfig } from './CgptEurekaChatEnvironmentService';

export interface CgptEurekaLmStudioValidationResult {
  errors: string[];
  verdict: LmStudioVerdict | 'not-run';
  reason: string;
}

export class CgptEurekaLmStudioValidationService {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: CgptEurekaLmStudioConfig,
    private readonly attachmentService: TestInfoAttachmentService
  ) {}

  public async validate(
    testCase: EurekaAiSearchCase,
    actualAnswer: string
  ): Promise<CgptEurekaLmStudioValidationResult> {
    console.info('--- LM Studio expected-answer validation');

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
        `case: ${testCase.caseId}`,
        `question: ${testCase.question}`,
        '',
        'expectedResult:',
        testCase.expectedResult,
        '',
        'actualAnswer:',
        actualAnswer
      ].join('\n')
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
