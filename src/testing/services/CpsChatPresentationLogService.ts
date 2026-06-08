import { promises as fs } from 'fs';
import path from 'path';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';

export type CpsLmStudioStatus = LmStudioVerdict | 'not-needed' | 'skipped' | 'unavailable' | 'not-run';
export type CpsFinalVerdict = 'Pass' | 'Fail';

export interface CpsChatPresentationLogEntry {
  caseId: string;
  title: string;
  question: string;
  authRole: string;
  answer: string;
  citationsCount: number;
  retrieval: {
    totalDataItems: number;
    totalChunks: number;
  };
  ruleValidationErrors: string[];
  lmStudioVerdict: CpsLmStudioStatus;
  lmStudioReason: string;
  finalErrors: string[];
  finalVerdict: CpsFinalVerdict;
}

export interface CpsExpectedAnswerPresentationLogEntry {
  caseId: string;
  title: string;
  question: string;
  expectedResult: string;
  source?: string;
  authRole: string;
  answer: string;
  lmStudioVerdict: LmStudioVerdict | 'not-run';
  lmStudioReason: string;
  finalErrors: string[];
  finalVerdict: CpsFinalVerdict;
}

export class CpsChatPresentationLogService {
  private readonly filePath: string;
  private readonly expectedAnswerFilePath: string;

  constructor(logDir = path.resolve(process.cwd(), 'Results', 'TableTestingResult')) {
    const timestamp = this.timestampForFileName();
    this.filePath = path.join(logDir, `cps-los-angeles-run-${timestamp}.md`);
    this.expectedAnswerFilePath = path.join(
      logDir,
      `matanga-los-angeles-expected-answer-run-${timestamp}.md`
    );
  }

  public buildFinalVerdict(finalErrors: string[]): CpsFinalVerdict {
    return finalErrors.length === 0 ? 'Pass' : 'Fail';
  }

  public async appendCaseResult(entry: CpsChatPresentationLogEntry): Promise<void> {
    await this.appendToFile(this.filePath, this.formatEntry(entry));
  }

  public async appendExpectedAnswerCaseResult(
    entry: CpsExpectedAnswerPresentationLogEntry
  ): Promise<void> {
    await this.appendToFile(this.expectedAnswerFilePath, this.formatExpectedAnswerEntry(entry));
  }

  private formatEntry(entry: CpsChatPresentationLogEntry): string {
    const lines = [
      `--- Test start: ${entry.caseId}`,
      `Title: ${entry.title}`,
      `Auth role: ${entry.authRole}`,
      `Question: ${entry.question}`,
      'Chat answer:',
      entry.answer || '(empty answer)',
      `Citations count: ${entry.citationsCount}`,
      `AnswerLog retrieval: totalDataItems=${entry.retrieval.totalDataItems}, totalChunks=${entry.retrieval.totalChunks}`,
      this.formatErrors('Rule validation errors', entry.ruleValidationErrors),
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      this.formatErrors('Final validation errors', entry.finalErrors),
      `Final verdict: ${entry.finalVerdict}`,
      `--- Test end: ${entry.caseId}`
    ];

    return lines.filter((line) => line.length > 0).join('\n');
  }

  private formatExpectedAnswerEntry(entry: CpsExpectedAnswerPresentationLogEntry): string {
    const lines = [
      `--- Test start: ${entry.caseId}`,
      `Title: ${entry.title}`,
      entry.source ? `Source: ${entry.source}` : undefined,
      `Auth role: ${entry.authRole}`,
      `Question: ${entry.question}`,
      `Expected result: ${entry.expectedResult}`,
      'Chat answer:',
      entry.answer || '(empty answer)',
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      this.formatErrors('Final validation errors', entry.finalErrors),
      `Final verdict: ${entry.finalVerdict}`,
      `--- Test end: ${entry.caseId}`
    ];

    return lines.filter((line): line is string => line !== undefined && line.length > 0).join('\n');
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

  private async appendToFile(filePath: string, content: string): Promise<void> {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const separator = await this.fileHasContent(filePath) ? '\n\n' : '';
    await fs.appendFile(filePath, `${separator}${content}\n`, 'utf8');
  }

  private async fileHasContent(filePath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);
      return stats.size > 0;
    } catch {
      return false;
    }
  }
}
