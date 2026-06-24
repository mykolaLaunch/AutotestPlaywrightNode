import { APIRequestContext, APIResponse } from '@playwright/test';
import { BaseApiRepository } from './BaseApiRepository';

export interface NameSearchBenchRequest {
  name: string;
  limit?: number;
  sources?: string[] | null;
  dataItemTypes?: string[] | null;
  fromUtc?: string | null;
  toUtc?: string | null;
}

export interface NameSearchBenchMatch {
  rank: number;
  dataItemId: string;
  title: string | null;
  source: string;
  dataItemType: string;
  coverage: number;
  score: number;
  isApproximate: boolean;
  createdAtUtc: string;
}

export interface NameSearchBenchResponse {
  count: number;
  elapsedMs: number;
  matches: NameSearchBenchMatch[];
}

export class NameSearchBenchRepository extends BaseApiRepository {
  protected endpoint = '/bench/name';

  constructor(request: APIRequestContext, apiBaseUrl: string) {
    super(request, apiBaseUrl);
  }

  public async postRaw(payload: NameSearchBenchRequest): Promise<APIResponse> {
    return this.request.post(this.getCompleteUrl(), {
      data: payload,
      headers: this.getResponseTypeHeaders(true)
    });
  }

  public async parseResponse(
    response: APIResponse
  ): Promise<{ body: NameSearchBenchResponse | null; errors: string[] }> {
    const errors: string[] = [];
    try {
      const body = await this.parseJsonResponse<NameSearchBenchResponse>(response);
      return { body, errors };
    } catch (err) {
      errors.push(
        `Failed to parse /bench/name response JSON: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      return { body: null, errors };
    }
  }

  public async readTextResponse(response: APIResponse): Promise<string> {
    return response.text();
  }
}
