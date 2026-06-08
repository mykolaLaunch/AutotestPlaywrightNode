import {
  ExternalAiSearchResultItem,
  ExternalAiSearchResultsResponse
} from '../../api/external/repositories/ExternalAiSearchRepository';

export interface ExternalAiPortValidationSummary {
  expectedPort: string;
  correctPortCount: number;
  nullPortCount: number;
  incorrectPortCount: number;
  incorrectPortValues: string[];
  portsCollectionCount: number;
  portsCollectionTitle?: string;
}

export interface ExternalAiSearchResultValidation {
  errors: string[];
  summary: ExternalAiPortValidationSummary;
}

export class ExternalAiSearchResultValidator {
  public validatePorts(
    response: ExternalAiSearchResultsResponse,
    expectedPort: string
  ): ExternalAiSearchResultValidation {
    const errors: string[] = [];
    const incorrectPortValues = new Set<string>();
    let correctPortCount = 0;
    let nullPortCount = 0;
    let incorrectPortCount = 0;
    let portsCollectionCount = 0;
    let portsCollectionTitle: string | undefined;

    for (const [collectionName, collection] of Object.entries(response)) {
      const results = Array.isArray(collection?.results) ? collection.results : [];

      if (collectionName === 'ports') {
        portsCollectionCount = results.length;
        portsCollectionTitle = this.getTitle(results[0]);

        if (results.length !== 1) {
          errors.push(`ports.results should contain exactly 1 item, got ${results.length}.`);
          continue;
        }

        if (!portsCollectionTitle) {
          errors.push('ports.results[0].title should be a non-empty string.');
          continue;
        }

        if (!this.titleMatchesPort(portsCollectionTitle, expectedPort)) {
          errors.push(
            `ports.results[0].title does not match expected port "${expectedPort}": ${portsCollectionTitle}`
          );
        }

        continue;
      }

      for (const [index, item] of results.entries()) {
        if (!this.hasOwnPortKey(item)) {
          continue;
        }

        const portValue = item.port;
        if (portValue === null) {
          nullPortCount += 1;
          continue;
        }

        if (portValue === expectedPort) {
          correctPortCount += 1;
          continue;
        }

        const formattedPortValue = this.formatPortValue(portValue);
        incorrectPortCount += 1;
        incorrectPortValues.add(formattedPortValue);
        errors.push(
          `${collectionName}.results[${index}].port should be null or "${expectedPort}", got ${formattedPortValue}.`
        );
      }
    }

    return {
      errors,
      summary: {
        expectedPort,
        correctPortCount,
        nullPortCount,
        incorrectPortCount,
        incorrectPortValues: Array.from(incorrectPortValues),
        portsCollectionCount,
        portsCollectionTitle
      }
    };
  }

  private hasOwnPortKey(item: ExternalAiSearchResultItem): boolean {
    return Object.prototype.hasOwnProperty.call(item, 'port');
  }

  private getTitle(item: ExternalAiSearchResultItem | undefined): string | undefined {
    return typeof item?.title === 'string' && item.title.trim().length > 0
      ? item.title
      : undefined;
  }

  private titleMatchesPort(title: string, expectedPort: string): boolean {
    const normalizedTitle = this.normalizeForMatch(title);
    const expectedParts = expectedPort
      .split(',')
      .map((part) => this.normalizeForMatch(part))
      .filter((part) => part.length > 0);

    return expectedParts.every((part) => normalizedTitle.includes(part));
  }

  private normalizeForMatch(value: string): string {
    return value
      .replace(/<[^>]+>/g, ' ')
      .replace(/&rsquo;/gi, "'")
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private formatPortValue(value: unknown): string {
    if (value === null) {
      return 'null';
    }

    if (typeof value === 'string') {
      return `"${value}"`;
    }

    return JSON.stringify(value);
  }
}
