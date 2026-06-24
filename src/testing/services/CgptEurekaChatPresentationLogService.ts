import { promises as fs } from 'fs';
import path from 'path';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';

export type CgptEurekaFinalVerdict = 'Pass' | 'Fail';

export interface CgptEurekaChatPresentationLogEntry {
  caseId: string;
  question: string;
  expectedResult: string;
  authRole: string;
  answer: string;
  citationsCount: number;
  retrieval: {
    totalDataItems: number;
    totalChunks: number;
  };
  lmStudioVerdict: LmStudioVerdict | 'not-run';
  lmStudioReason: string;
  finalErrors: string[];
  finalVerdict: CgptEurekaFinalVerdict;
}

export class CgptEurekaChatPresentationLogService {
  private readonly filePath: string;

  constructor(logDir = path.resolve(process.cwd(), 'Results', 'CGPT', 'Eureka_v1')) {
    this.filePath = path.join(logDir, `cgpt-eureka-chat-run-${this.timestampForFileName()}.md`);
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public buildFinalVerdict(finalErrors: string[]): CgptEurekaFinalVerdict {
    return finalErrors.length === 0 ? 'Pass' : 'Fail';
  }

  public async appendCaseResult(entry: CgptEurekaChatPresentationLogEntry): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const separator = await this.fileHasContent() ? '\n\n' : '';
    await fs.appendFile(this.filePath, `${separator}${this.formatEntry(entry)}\n`, 'utf8');
  }

  private formatEntry(entry: CgptEurekaChatPresentationLogEntry): string {
    const lines = [
      `--- Test start: ${entry.caseId}`,
      `Auth role: ${entry.authRole}`,
      `Question: ${entry.question}`,
      `Expected result: ${entry.expectedResult}`,
      'Chat answer:',
      entry.answer || '(empty answer)',
      `Citations count: ${entry.citationsCount}`,
      `AnswerLog retrieval: totalDataItems=${entry.retrieval.totalDataItems}, totalChunks=${entry.retrieval.totalChunks}`,
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      this.formatErrors('Final validation errors', entry.finalErrors),
      `Final verdict: ${entry.finalVerdict}`,
      `--- Test end: ${entry.caseId}`
    ];

    return lines.join('\n');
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
