type SummaryValue = string | number | boolean | null | undefined | string[] | number[];

interface RequestLogInput {
  method: string;
  endpoint: string;
  auth: string;
  expect: string;
}

interface ResponseLogInput {
  method: string;
  endpoint: string;
  status?: number;
  summary?: Record<string, SummaryValue>;
  errors?: string[];
}

export class AuthSmokeLogger {
  public request(input: RequestLogInput): void {
    console.info(
      `[request] ${input.method} ${input.endpoint} | auth=${input.auth} | expect=${input.expect}`
    );
  }

  public response(input: ResponseLogInput): void {
    const statusText = typeof input.status === 'number' ? String(input.status) : 'not received';
    const summaryText = this.formatSummary(input.summary);
    const validationText =
      input.errors && input.errors.length > 0 ? `FAIL(${input.errors.length})` : 'PASS';

    console.info(
      `[response] ${input.method} ${input.endpoint} | status=${statusText} | ${summaryText} | validation=${validationText}`
    );

    if (input.errors && input.errors.length > 0) {
      console.info(`[validation-errors] ${input.errors.join(' | ')}`);
    }
  }

  public tokenRequest(role: string, username: string, tokenUrl: string | undefined): void {
    console.info(
      `[request] POST ${this.compactTokenUrl(tokenUrl)} | auth=credentials for role=${role}, username=${username} | expect=access_token`
    );
  }

  public tokenResponse(role: string, summary: Record<string, SummaryValue>, errors: string[]): void {
    const validationText = errors.length > 0 ? `FAIL(${errors.length})` : 'PASS';
    console.info(
      `[response] POST token endpoint | role=${role} | ${this.formatSummary(summary)} | validation=${validationText}`
    );

    if (errors.length > 0) {
      console.info(`[validation-errors] ${errors.join(' | ')}`);
    }
  }

  private formatSummary(summary?: Record<string, SummaryValue>): string {
    if (!summary || Object.keys(summary).length === 0) {
      return 'summary=none';
    }

    const parts = Object.entries(summary).map(([key, value]) => `${key}=${this.formatValue(value)}`);
    return `summary=${parts.join(', ')}`;
  }

  private formatValue(value: SummaryValue): string {
    if (Array.isArray(value)) {
      return `[${value.slice(0, 6).join(',')}${value.length > 6 ? ',...' : ''}]`;
    }
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    return String(value);
  }

  private compactTokenUrl(tokenUrl: string | undefined): string {
    if (!tokenUrl) return 'AUTH_TOKEN_URL';

    try {
      const url = new URL(tokenUrl);
      return `${url.origin}${url.pathname}`;
    } catch {
      return 'AUTH_TOKEN_URL';
    }
  }
}
