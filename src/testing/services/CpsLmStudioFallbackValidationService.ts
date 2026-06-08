import { APIRequestContext } from '@playwright/test';
import { CpsLosAngelesCase } from '../repositories/TestCaseRepository';
import { LmStudioRepository } from '../repositories/LmStudioRepository';
import {
  LmStudioAnswerJudge,
  LmStudioJudgeResult
} from '../validators/LmStudioAnswerJudge';
import { CpsLmStudioStatus } from './CpsChatPresentationLogService';
import { CpsLmStudioConfig } from './CpsChatQualityEnvironmentService';
import { TestInfoAttachmentService } from './TestInfoAttachmentService';

export interface CpsLmStudioFallbackValidationResult {
  errors: string[];
  verdict: CpsLmStudioStatus;
  reason: string;
}

export class CpsLmStudioFallbackValidationService {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: CpsLmStudioConfig,
    private readonly attachmentService: TestInfoAttachmentService
  ) {}

  public async validate(
    testCase: CpsLosAngelesCase,
    answer: string,
    ruleValidationErrors: string[]
  ): Promise<CpsLmStudioFallbackValidationResult> {
    console.info('--- LM Studio fallback validation');
    console.info(`LM Studio enabled: ${this.config.enabled}`);

    if (!this.config.enabled) {
      console.info('LM Studio fallback skipped: LM_STUDIO_ENABLED is not true.');
      return {
        errors: ruleValidationErrors,
        verdict: 'skipped',
        reason: 'LM Studio fallback skipped: LM_STUDIO_ENABLED is not true.'
      };
    }

    if (!testCase.knownFacts || testCase.knownFacts.length === 0) {
      const reason = `LM Studio fallback unavailable: knownFacts are missing for ${testCase.id}.`;
      console.warn(reason);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.id}-unavailable`,
        'LM Studio fallback was enabled, but knownFacts are missing for this test case.'
      );
      return {
        errors: ruleValidationErrors,
        verdict: 'unavailable',
        reason
      };
    }

    console.info(`LM Studio base URL: ${this.config.baseUrl}`);
    console.info(`LM Studio model: ${this.config.model}`);
    console.info(`LM Studio timeout: ${this.config.timeoutMs} ms`);
    console.info(`Known facts count: ${testCase.knownFacts.length}`);
    await this.attachmentService.attachText(
      `lm-studio-${testCase.id}-input-summary`,
      [
        `case: ${testCase.id} - ${testCase.title}`,
        `question: ${testCase.question}`,
        '',
        'ruleValidationErrors:',
        this.formatErrors(ruleValidationErrors),
        '',
        'knownFacts:',
        testCase.knownFacts.map((fact) => `- ${fact}`).join('\n')
      ].join('\n')
    );

    try {
      const result = await this.createJudge().judgeAnswer({
        testCase,
        actualAnswer: answer,
        ruleValidationErrors
      });

      console.info(`LM Studio verdict: ${result.verdict}`);
      console.info(`LM Studio reason: ${result.reason}`);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.id}-verdict`,
        this.formatLmStudioResult(result)
      );

      if (result.verdict === 'correct') {
        console.info('LM Studio fallback accepted the answer after rule-based validation failed.');
        return {
          errors: [],
          verdict: result.verdict,
          reason: result.reason
        };
      }

      return {
        errors: [
          ...ruleValidationErrors,
          `LM Studio fallback verdict: incorrect. Reason: ${result.reason}`,
          this.formatKnownFactsForFailure(testCase)
        ],
        verdict: result.verdict,
        reason: result.reason
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`LM Studio fallback unavailable: ${message}`);
      await this.attachmentService.attachText(
        `lm-studio-${testCase.id}-unavailable`,
        `LM Studio fallback was attempted but unavailable.\nReason: ${message}`
      );
      return {
        errors: [...ruleValidationErrors, this.formatKnownFactsForFailure(testCase)],
        verdict: 'unavailable',
        reason: message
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
      )
    );
  }

  private formatErrors(errors: string[]): string {
    return errors.map((error) => `- ${error}`).join('\n');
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

  private formatKnownFactsForFailure(testCase: CpsLosAngelesCase): string {
    const knownFacts = testCase.knownFacts ?? [];
    if (knownFacts.length === 0) {
      return `LM Studio known facts used for ${testCase.id}: none`;
    }

    return [
      `LM Studio known facts used for ${testCase.id}:`,
      ...knownFacts.map((fact, index) => `${index + 1}. ${fact}`)
    ].join('\n');
  }
}
