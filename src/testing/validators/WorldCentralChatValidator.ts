import { ChatResponse } from '../../api/models/chat';
import { WorldCentralChatCase } from '../services/WorldCentralChatCaseBuilder';
import { ValidationResult } from './ValidationResult';

export class WorldCentralChatValidator {
  public validateChatStatus(status: number, caseId: string): ValidationResult {
    const errors: string[] = [];
    if (status !== 200) {
      errors.push(`${caseId}: POST /chat expected HTTP 200, got ${status}.`);
    }
    return { errors };
  }

  public validateChatBody(body: ChatResponse | null, testCase: WorldCentralChatCase): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push(`${testCase.caseId}: chat response body was not parsed.`);
      return { errors };
    }

    if (typeof body.answer !== 'string' || body.answer.trim().length === 0) {
      errors.push(`${testCase.caseId}: chat answer is empty.`);
    }
    if (!Array.isArray(body.citations)) {
      errors.push(`${testCase.caseId}: citations should be an array.`);
    }

    return { errors };
  }

  public validateWorldCentralEvidence(
    body: ChatResponse | null,
    testCase: WorldCentralChatCase
  ): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push(`${testCase.caseId}: chat response body was not parsed.`);
      return { errors };
    }

    const citationEvidence = (body.citations ?? []).some(
      (citation) =>
        citation.source === 'world-central' &&
        (citation.externalId === testCase.record.externalId ||
          citation.titleOrSubject === this.getExpectedCitationTitle(testCase))
    );

    const retrievalEvidence = (body.answerLog?.retrieval?.chunks ?? []).some(
      (chunk) =>
        chunk.dataItem?.source === 'world-central' &&
        chunk.dataItem.externalId === testCase.record.externalId
    );

    if (!citationEvidence && !retrievalEvidence) {
      errors.push(
        `${testCase.caseId}: response does not show citation or answerLog evidence for world-central externalId=${testCase.record.externalId}.`
      );
    }

    return { errors };
  }

  public validateNoWrongSourceCitation(body: ChatResponse | null, testCase: WorldCentralChatCase): ValidationResult {
    const errors: string[] = [];
    if (!body || !Array.isArray(body.citations) || body.citations.length === 0) {
      return { errors };
    }

    const hasWorldCentralCitation = body.citations.some((citation) => citation.source === 'world-central');
    const hasOnlyOtherSources = body.citations.every((citation) => citation.source !== 'world-central');
    if (!hasWorldCentralCitation && hasOnlyOtherSources) {
      errors.push(
        `${testCase.caseId}: response citations exist but none are from world-central. Sources: ${body.citations
          .map((citation) => String(citation.source))
          .join(', ')}.`
      );
    }

    return { errors };
  }

  private getExpectedCitationTitle(testCase: WorldCentralChatCase): string {
    return testCase.record.titleSearch ?? testCase.record.externalId;
  }
}
