import { APIRequestContext, APIResponse, expect } from '@playwright/test';

export abstract class BaseApiRepository {
  protected readonly request: APIRequestContext;
  protected readonly baseUrl: string;
  protected endpoint = '';
  private isUseJsonResponse = false;
  private authHeaders: Record<string, string> = {};

  protected constructor(request: APIRequestContext, baseUrl: string) {
    this.request = request;
    this.baseUrl = baseUrl;
  }

  public useJsonResponse(useJson = true): this {
    this.isUseJsonResponse = useJson;
    return this;
  }

  public withBearerToken(token: string): this {
    this.authHeaders = {
      Authorization: `Bearer ${token}`
    };
    return this;
  }

  public withAuthorizationHeader(value: string): this {
    this.authHeaders = {
      Authorization: value
    };
    return this;
  }

  public withApiKey(apiKey: string, headerName = 'X-Api-Key'): this {
    this.authHeaders = {
      [headerName]: apiKey
    };
    return this;
  }

  public withoutAuth(): this {
    this.authHeaders = {};
    return this;
  }

  protected getResponseTypeHeaders(isJson?: boolean): Record<string, string> {
    if (isJson || this.isUseJsonResponse) {
      return {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...this.authHeaders
      };
    }

    return {
      Accept: 'text/plain',
      ...this.authHeaders
    };
  }

  protected getCompleteUrl(): string {
    return `${this.baseUrl}${this.endpoint}`;
  }

  public checkForApiErrors(response: string | Record<string, unknown>): void {
    const objectResponse =
      typeof response === 'string' ? (JSON.parse(response) as Record<string, unknown>) : response;

    if (!objectResponse || typeof objectResponse !== 'object') {
      throw new Error('Empty or invalid API response');
    }

    const root = (objectResponse.root as Record<string, unknown> | undefined) ?? objectResponse;
    const apiError = root.error;

    if (typeof apiError === 'string' && apiError.length > 0) {
      throw new Error(`API returned error: ${apiError}`);
    }
  }

  private async processResponse(responseText: string): Promise<unknown> {
    return JSON.parse(responseText);
  }

  protected async parseJsonResponse<T>(response: APIResponse): Promise<T> {
    const responseText = await response.text();
    return (await this.processResponse(responseText)) as T;
  }

  public async processSuccessResponse<T>(response: APIResponse): Promise<T> {
    await expect(response).toBeOK();
    const responseText = await response.text();
    const result = (await this.processResponse(responseText)) as T;
    this.checkForApiErrors(result as Record<string, unknown>);
    return result;
  }

  public async processFailedResponse<T>(response: APIResponse): Promise<T> {
    await expect(response).not.toBeOK();
    const responseText = await response.text();
    return (await this.processResponse(responseText)) as T;
  }
}
