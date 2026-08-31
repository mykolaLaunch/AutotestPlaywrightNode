import { APIRequestContext } from '@playwright/test';
import { LmStudioRepository } from '../repositories/LmStudioRepository';
import { UniversalAnswerQualityCase } from '../repositories/UniversalAnswerQualityRepository';
import { TestInfoAttachmentService } from '../services/TestInfoAttachmentService';
import { UniversalAnswerQualityLmStudioConfig } from '../services/UniversalAnswerQualityEnvironmentService';
import {
  LmStudioAnswerJudge,
  LmStudioJudgeResult,
  LmStudioVerdict
} from './LmStudioAnswerJudge';

export interface UniversalAnswerQualityValidationResult {
  errors: string[];
  verdict: LmStudioVerdict | 'not-run' | 'validation-issue';
  reason: string;
}

export class UniversalAnswerQualityValidator {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: UniversalAnswerQualityLmStudioConfig,
    private readonly attachmentService: TestInfoAttachmentService
  ) {}

  public async validate(
    testCase: UniversalAnswerQualityCase,
    actualAnswer: string
  ): Promise<UniversalAnswerQualityValidationResult> {
    console.info('--- LM Studio expected-answer validation');

    if (!actualAnswer.trim()) {
      return {
        errors: ['Response did not contain a non-empty answer.'],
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
        testCase.title ? `title: ${testCase.title}` : undefined,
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

    const judgeInput = {
      caseId: testCase.caseId,
      question: testCase.question,
      expectedResult: testCase.expectedResult,
      actualAnswer
    };
    const attemptErrors: string[] = [];

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const result = await this.createJudge().judgeExpectedResultAnswer(judgeInput);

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
        attemptErrors.push(`attempt ${attempt}: ${reason}`);
        console.warn(`LM Studio validation attempt ${attempt} failed: ${reason}`);

        if (attempt === 1) {
          console.info('Retrying LM Studio validation once.');
        }
      }
    }

    const reason =
      `Result could not be validated after 2 LM Studio attempts. ${attemptErrors.join('; ')}`;
    console.warn(reason);
    await this.attachmentService.attachText(
      `lm-studio-${testCase.caseId}-validation-issue`,
      reason
    );

    return {
      errors: [],
      verdict: 'validation-issue',
      reason
    };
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
