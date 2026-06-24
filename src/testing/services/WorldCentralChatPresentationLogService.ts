import { promises as fs } from 'fs';
import path from 'path';
import { ChatResponse } from '../../api/models/chat';
import { LmStudioVerdict } from '../validators/LmStudioAnswerJudge';
import { WorldCentralChatCase } from './WorldCentralChatCaseBuilder';

export type WorldCentralChatFinalVerdict = 'Pass' | 'Fail';
export type WorldCentralLmStudioStatus = LmStudioVerdict | 'not-run';

export interface WorldCentralChatPresentationLogEntry {
  testCase: WorldCentralChatCase;
  answer: string;
  chatStatus: number;
  citationsCount: number;
  retrieval: {
    totalDataItems: number;
    totalChunks: number;
  };
  lmStudioVerdict: WorldCentralLmStudioStatus;
  lmStudioReason: string;
  finalErrors: string[];
  finalVerdict: WorldCentralChatFinalVerdict;
  responseBody: ChatResponse | null;
}

export class WorldCentralChatPresentationLogService {
  private readonly filePath: string;

  constructor(logDir = path.resolve(process.cwd(), 'Results', 'worldCentralChat')) {
    this.filePath = path.join(logDir, `world-central-chat-run-${this.timestampForFileName()}.md`);
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public buildFinalVerdict(finalErrors: string[]): WorldCentralChatFinalVerdict {
    return finalErrors.length === 0 ? 'Pass' : 'Fail';
  }

  public async appendCaseResult(entry: WorldCentralChatPresentationLogEntry): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const separator = await this.fileHasContent() ? '\n\n' : '';
    await fs.appendFile(this.filePath, `${separator}${this.formatEntry(entry)}\n`, 'utf8');
  }

  private formatEntry(entry: WorldCentralChatPresentationLogEntry): string {
    return [
      `--- Test start: ${entry.testCase.caseId}`,
      `Title: ${entry.testCase.title}`,
      `Kind: ${entry.testCase.kind}`,
      `Endpoint: ${entry.testCase.endpoint}`,
      `Question: ${entry.testCase.question}`,
      '',
      'Selected Neo4j record:',
      `source: world-central`,
      `collectionId: ${entry.testCase.record.collectionId}`,
      `externalId: ${entry.testCase.record.externalId}`,
      `titleSearch: ${entry.testCase.record.titleSearch ?? '(none)'}`,
      `rawVersionId: ${entry.testCase.record.rawVersionId ?? '(none)'}`,
      '',
      'Known facts:',
      ...entry.testCase.knownFacts.map((fact) => `- ${fact}`),
      '',
      `Chat status: ${entry.chatStatus}`,
      'Chat answer:',
      entry.answer || '(empty answer)',
      `Citations count: ${entry.citationsCount}`,
      `AnswerLog retrieval: totalDataItems=${entry.retrieval.totalDataItems}, totalChunks=${entry.retrieval.totalChunks}`,
      `LM Studio verdict: ${entry.lmStudioVerdict}`,
      `LM Studio reason: ${entry.lmStudioReason}`,
      this.formatErrors('Final validation errors', entry.finalErrors),
      `Final verdict: ${entry.finalVerdict}`,
      `--- Test end: ${entry.testCase.caseId}`
    ].join('\n');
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
