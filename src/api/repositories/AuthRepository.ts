import { APIRequestContext, APIResponse } from '@playwright/test';
import { AuthConfigResponse, AuthMeResponse, AuthModeResponse } from '../models/auth';
import { BaseApiRepository } from './BaseApiRepository';

export class AuthRepository extends BaseApiRepository {
  protected endpoint = '/auth';

  constructor(request: APIRequestContext, apiBaseUrl: string) {
    super(request, apiBaseUrl);
  }

  public async getModeRaw(): Promise<APIResponse> {
    return this.request.get(`${this.getCompleteUrl()}/mode`, {
      headers: this.getResponseTypeHeaders(true)
    });
  }

  public async getConfigRaw(): Promise<APIResponse> {
    return this.request.get(`${this.getCompleteUrl()}/config`, {
      headers: this.getResponseTypeHeaders(true)
    });
  }

  public async getMeRaw(): Promise<APIResponse> {
    return this.request.get(`${this.getCompleteUrl()}/me`, {
      headers: this.getResponseTypeHeaders(true)
    });
  }

  public async logoutRaw(): Promise<APIResponse> {
    return this.request.post(`${this.getCompleteUrl()}/logout`, {
      headers: this.getResponseTypeHeaders(false)
    });
  }

  public async parseModeResponse(
    response: APIResponse
  ): Promise<{ body: AuthModeResponse | null; errors: string[] }> {
    return this.parseJsonBody<AuthModeResponse>(response, '/auth/mode');
  }

  public async parseConfigResponse(
    response: APIResponse
  ): Promise<{ body: AuthConfigResponse | null; errors: string[] }> {
    return this.parseJsonBody<AuthConfigResponse>(response, '/auth/config');
  }

  public async parseMeResponse(
    response: APIResponse
  ): Promise<{ body: AuthMeResponse | null; errors: string[] }> {
    return this.parseJsonBody<AuthMeResponse>(response, '/auth/me');
  }

  private async parseJsonBody<T>(
    response: APIResponse,
    endpoint: string
  ): Promise<{ body: T | null; errors: string[] }> {
    const errors: string[] = [];
    try {
      const body = await this.parseJsonResponse<T>(response);
      return { body, errors };
    } catch (err) {
      errors.push(
        `Failed to parse ${endpoint} response JSON: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      return { body: null, errors };
    }
  }
}
