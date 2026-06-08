import { promises as fs } from 'fs';
import path from 'path';
import { ExternalAiPortValidationSummary } from '../validators/ExternalAiSearchResultValidator';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';

export type ExternalAiFinalVerdict = 'Pass' | 'Partially Pass' | 'Fail';

export interface ExternalAiPresentationLogEntry {
  caseId: string;
  question: string;
  expectedResult: string;
  aiOverviewAnswer: string;
  portValidationEnabled: boolean;
  portSummary?: ExternalAiPortValidationSummary;
  searchResultErrors: string[];
  lmStudioVerdict: LmStudioVerdict | 'not-run';
  lmStudioReason: string;
  finalVerdict: ExternalAiFinalVerdict;
}

export class ExternalAiPresentationLogService {
  private readonly filePath: string;

  constructor(logDir = path.resolve(process.cwd(), 'Results', 'externalAi')) {
    this.filePath = path.join(logDir, `external-ai-run-${this.timestampForFileName()}.md`);
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public buildFinalVerdict(
    lmStudioVerdict: LmStudioVerdict | 'not-run',
    searchResultErrors: string[],
    portValidationEnabled = true
  ): ExternalAiFinalVerdict {
    const isAnswerCorrect = lmStudioVerdict === 'correct';

    if (!portValidationEnabled) {
      return isAnswerCorrect ? 'Pass' : 'Fail';
    }

    const areSearchResultsCorrect = searchResultErrors.length === 0;

    if (isAnswerCorrect && areSearchResultsCorrect) {
      return 'Pass';
    }

    if (!isAnswerCorrect && !areSearchResultsCorrect) {
      return 'Fail';
    }

    return 'Partially Pass';
  }

  public async appendCaseResult(entry: ExternalAiPresentationLogEntry): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const separator = await this.fileHasContent() ? '\n\n' : '';
    await fs.appendFile(this.filePath, `${separator}${this.formatEntry(entry)}\n`, 'utf8');
  }

  private formatEntry(entry: ExternalAiPresentationLogEntry): string {
    const lines = [
      `--- Test start: ${entry.caseId}`,
      `Question: ${entry.question}`,
      `Expected result: ${entry.expectedResult}`,
      'AI overview endpoint answer:',
      entry.aiOverviewAnswer || '(empty answer)',
      this.formatPortValidation(entry),
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      `Final verdict: ${this.formatFinalVerdict(entry.finalVerdict, entry.portValidationEnabled)}`,
      `--- Test end: ${entry.caseId}`
    ];

    if (entry.searchResultErrors.length > 0) {
      lines.splice(
        lines.length - 3,
        0,
        'Search result port validation errors:',
        ...entry.searchResultErrors.map((error) => `- ${error}`)
      );
    }

    return lines.join('\n');
  }

  private formatPortValidation(entry: ExternalAiPresentationLogEntry): string {
    if (!entry.portValidationEnabled) {
      return 'Search result port validation: skipped for this test case.';
    }

    if (!entry.portSummary) {
      return 'Search result port validation: no summary was recorded.';
    }

    return this.formatPortSummary(entry.portSummary);
  }

  private formatPortSummary(summary: ExternalAiPortValidationSummary): string {
    const correctCount = summary.correctPortCount + summary.nullPortCount;
    const incorrectValues =
      summary.incorrectPortValues.length > 0
        ? summary.incorrectPortValues.join(', ')
        : 'none';

    return [
      `Ports in search results: correct(${summary.expectedPort}/null): ${correctCount}, incorrect (${incorrectValues}): ${summary.incorrectPortCount}`,
      `Ports collection: count=${summary.portsCollectionCount}, title=${summary.portsCollectionTitle ?? '(none)'}`
    ].join('\n');
  }

  private formatFinalVerdict(
    verdict: ExternalAiFinalVerdict,
    portValidationEnabled: boolean
  ): string {
    if (!portValidationEnabled) {
      return verdict === 'Pass'
        ? 'Pass (correct answer; port validation skipped)'
        : 'Fail (incorrect answer; port validation skipped)';
    }

    if (verdict === 'Pass') {
      return 'Pass (correct answer and all search results have correct port data)';
    }

    if (verdict === 'Partially Pass') {
      return 'Partially Pass (correct answer with incorrect ports, or incorrect answer with correct ports)';
    }

    return 'Fail (incorrect answer and incorrect ports present)';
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
