import { ChatResponse } from '../../api/models/chat';
import { ValidationResult } from './ValidationResult';

export interface FileSystemCitationValidationOptions {
  titleOrSubject: string;
}

export class CitationsValidator {
  public validateFileSystemCitation(
    body: ChatResponse,
    options: FileSystemCitationValidationOptions
  ): ValidationResult {
    const citations = Array.isArray(body.citations) ? body.citations : [];
    const hasExpectedCitation = citations.some(
      (citation) =>
        citation.source === 'file-system' && citation.titleOrSubject === options.titleOrSubject
    );

    console.info(
      `File-system citation for "${options.titleOrSubject}": ${hasExpectedCitation ? 'found' : 'missing'}`
    );

    if (hasExpectedCitation) {
      return { errors: [] };
    }

    return {
      errors: ['Response not based on file data!']
    };
  }
}
