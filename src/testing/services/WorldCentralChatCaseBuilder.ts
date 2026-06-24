import { WorldCentralChatRecord } from '../../neo4j/WorldCentralDataItemRepository';

export type WorldCentralChatCaseKind = 'known-item' | 'content';

export interface WorldCentralChatCase {
  caseId: string;
  title: string;
  kind: WorldCentralChatCaseKind;
  endpoint: string;
  question: string;
  expectedResult: string;
  knownFacts: string[];
  record: WorldCentralChatRecord;
}

export class WorldCentralChatCaseBuilder {
  public buildKnownItemCase(endpoint: string, record: WorldCentralChatRecord): WorldCentralChatCase {
    const title = this.getRecordTitle(record);
    const knownFacts = this.extractKnownFacts(record, 6);

    return {
      caseId: `WC-CHAT-KNOWN-${endpoint}`,
      title: `Known-item chat finds World Central ${endpoint} record`,
      kind: 'known-item',
      endpoint,
      question: this.buildKnownItemQuestion(endpoint, title),
      expectedResult: [
        `The answer should identify the requested World Central record titled "${title}".`,
        `The answer should be grounded in source "world-central", collectionId "${record.collectionId}", externalId "${record.externalId}".`,
        'The answer must not identify an unrelated source or a different World Central endpoint.',
        '',
        'Known record facts:',
        ...knownFacts.map((fact) => `- ${fact}`)
      ].join('\n'),
      knownFacts,
      record
    };
  }

  public buildContentCase(endpoint: string, record: WorldCentralChatRecord): WorldCentralChatCase {
    const title = this.getRecordTitle(record);
    const knownFacts = this.extractKnownFacts(record, 10);

    return {
      caseId: `WC-CHAT-CONTENT-${endpoint}`,
      title: `Content chat answers from World Central ${endpoint} chunk facts`,
      kind: 'content',
      endpoint,
      question: this.buildContentQuestion(endpoint, title),
      expectedResult: [
        `The answer should answer the question using only the supplied World Central ${endpoint} record facts.`,
        `The answer should refer to the requested record "${title}" and should not switch to another source or endpoint.`,
        'It does not need to repeat every fact, but it must include the core facts relevant to the question and avoid unsupported details.',
        '',
        'Known facts:',
        ...knownFacts.map((fact) => `- ${fact}`)
      ].join('\n'),
      knownFacts,
      record
    };
  }

  public getRecordTitle(record: WorldCentralChatRecord): string {
    const heading = this.extractFirstHeading(record.chunkText);
    if (heading) return heading;

    if (record.titleSearch?.trim()) {
      return record.titleSearch.trim();
    }

    return `${record.collectionId} ${record.externalId}`;
  }

  private buildKnownItemQuestion(endpoint: string, title: string): string {
    if (endpoint === 'apartments') {
      return `Find the World Central apartment record named "${title}".`;
    }
    if (endpoint === 'operating_hours') {
      return `Find the World Central operating hours record named "${title}".`;
    }
    return `Find the World Central survey record named "${title}".`;
  }

  private buildContentQuestion(endpoint: string, title: string): string {
    if (endpoint === 'apartments') {
      return `Using World Central data, what apartment details are listed for "${title}", such as deck, occupancy, type, or configuration?`;
    }
    if (endpoint === 'operating_hours') {
      return `Using World Central data, what status and hours details are listed for "${title}"?`;
    }
    return `Using World Central data, what status and key details are listed for the survey "${title}"?`;
  }

  private extractFirstHeading(text: string): string | null {
    const line = text
      .split(/\r?\n/)
      .map((item) => item.trim())
      .find((item) => item.startsWith('# '));

    if (!line) return null;
    const title = line.replace(/^#\s+/, '').trim();
    return title.length > 0 ? title : null;
  }

  private extractKnownFacts(record: WorldCentralChatRecord, limit: number): string[] {
    const title = this.getTitleFact(record);
    const lines = record.chunkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .filter((line) => !line.startsWith('# '))
      .filter((line) => !line.startsWith('## '))
      .filter((line) => !line.match(/^-{3,}$/))
      .map((line) => line.replace(/^\-\s*/, '').trim())
      .filter((line) => line.length > 0)
      .slice(0, Math.max(1, limit - 1));

    return [title, ...lines].slice(0, limit);
  }

  private getTitleFact(record: WorldCentralChatRecord): string {
    return `Record identity: source=world-central, collectionId=${record.collectionId}, externalId=${record.externalId}, title=${this.getRecordTitle(record)}`;
  }
}
