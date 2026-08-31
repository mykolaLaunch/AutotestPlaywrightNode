import { promises as fs } from 'fs';
import path from 'path';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';
import {
  UniversalAnswerQualityAnswerResult,
  UniversalAnswerQualityCase
} from '../repositories/UniversalAnswerQualityRepository';
import { UniversalAnswerQualityTarget } from './UniversalAnswerQualityEnvironmentService';

export type UniversalAnswerQualityFinalVerdict = 'Pass' | 'Fail' | 'Validation issue';

export interface UniversalAnswerQualityPresentationLogEntry {
  testCase: UniversalAnswerQualityCase;
  target: UniversalAnswerQualityTarget;
  targetDisplayName: string;
  answerResult: UniversalAnswerQualityAnswerResult | null;
  lmStudioVerdict: LmStudioVerdict | 'not-run' | 'validation-issue';
  lmStudioReason: string;
  finalErrors: string[];
  finalVerdict: UniversalAnswerQualityFinalVerdict;
}

export class UniversalAnswerQualityPresentationLogService {
  private readonly filePath: string;

  constructor(
    logDir: string,
    private readonly target: UniversalAnswerQualityTarget
  ) {
    this.filePath = path.join(
      logDir,
      `${target}-answer-quality-run-${this.timestampForFileName()}.md`
    );
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public buildFinalVerdict(
    finalErrors: string[],
    lmStudioVerdict: UniversalAnswerQualityPresentationLogEntry['lmStudioVerdict']
  ): UniversalAnswerQualityFinalVerdict {
    if (finalErrors.length > 0) {
      return 'Fail';
    }

    if (lmStudioVerdict === 'validation-issue') {
      return 'Validation issue';
    }

    return 'Pass';
  }

  public async appendCaseResult(
    entry: UniversalAnswerQualityPresentationLogEntry
  ): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const separator = await this.fileHasContent() ? '\n\n' : '';
    await fs.appendFile(this.filePath, `${separator}${this.formatEntry(entry)}\n`, 'utf8');
  }

  private formatEntry(entry: UniversalAnswerQualityPresentationLogEntry): string {
    const answerResult = entry.answerResult;
    const metadata = this.formatCaseMetadata(entry.testCase);

    return [
      `--- Test start: ${entry.testCase.caseId}`,
      `Target: ${entry.targetDisplayName} (${entry.target})`,
      entry.testCase.title ? `Title: ${entry.testCase.title}` : undefined,
      entry.testCase.source ? `Source: ${entry.testCase.source}` : undefined,
      metadata ? `Case metadata: ${metadata}` : undefined,
      `Question: ${entry.testCase.question}`,
      `Sent question: ${answerResult?.sentQuestion ?? entry.testCase.question}`,
      `Expected result: ${entry.testCase.expectedResult}`,
      answerResult?.authRole ? `Auth role: ${answerResult.authRole}` : undefined,
      answerResult?.responseStatus ? `Response status: ${answerResult.responseStatus}` : undefined,
      'Answer:',
      answerResult?.answer || '(empty answer)',
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      this.formatErrors('Final validation errors', entry.finalErrors),
      `Final verdict: ${entry.finalVerdict}`,
      `--- Test end: ${entry.testCase.caseId}`
    ]
      .filter((line): line is string => line !== undefined)
      .join('\n');
  }

  private formatCaseMetadata(testCase: UniversalAnswerQualityCase): string {
    const excluded = new Set(['caseId', 'title', 'question', 'expectedResult', 'source']);
    const metadata = Object.entries(testCase).filter(([key]) => !excluded.has(key));
    if (metadata.length === 0) {
      return '';
    }

    return metadata
      .map(([key, value]) => `${key}=${this.formatMetadataValue(value)}`)
      .join(', ');
  }

  private formatMetadataValue(value: unknown): string {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return String(value);
    return JSON.stringify(value);
  }

  private formatErrors(title: string, errors: string[]): string {
    if (errors.length === 0) {
      return `${title}: none`;
    }

    return [`${title}:`, ...errors.map((error) => `- ${error}`)].join('\n');
  }

  private timestampForFileName(): string {
    return new Date().toISOString().replace(/[:.]/g, '-');
  }

  private async fileHasContent(): Promise<boolean> {
    try {
      const stats = await fs.stat(this.filePath);
      return stats.size > 0;
    } catch {
      return false;
    }
  }
}
