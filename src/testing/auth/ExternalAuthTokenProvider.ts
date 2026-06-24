import { APIRequestContext } from '@playwright/test';
import { AuthRole, TokenResponse } from '../../api/models/auth';

export interface ExternalPasswordGrantAuthConfig {
  tokenUrl: string;
  clientId: string;
  scope: string;
  grantType: string;
  username: string;
  password: string;
  role: AuthRole;
}

export interface ExternalRoleToken {
  role: AuthRole;
  username: string;
  accessToken: string;
  expiresAtMs: number;
}

export class ExternalAuthTokenProvider {
  private cachedToken?: ExternalRoleToken;

  constructor(
    private readonly request: APIRequestContext,
    private readonly config: ExternalPasswordGrantAuthConfig
  ) {}

  public async getToken(): Promise<ExternalRoleToken> {
    if (this.cachedToken && this.cachedToken.expiresAtMs > Date.now() + 30_000) {
      return this.cachedToken;
    }

    const response = await this.request.post(this.config.tokenUrl, {
      form: {
        grant_type: this.config.grantType,
        client_id: this.config.clientId,
        username: this.config.username,
        password: this.config.password,
        scope: this.config.scope
      }
    });

    let body: TokenResponse;
    try {
      body = (await response.json()) as TokenResponse;
    } catch (err) {
      throw new Error(
        `Failed to parse external token response for role=${this.config.role}, status=${response.status()}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }

    if (!response.ok() || !body.access_token) {
      const details = body.error_description ?? body.error ?? 'no access_token in response';
      throw new Error(
        `Failed to get external token for role=${this.config.role}, status=${response.status()}: ${details}`
      );
    }

    const expiresInSeconds = Number.isFinite(body.expires_in) ? Number(body.expires_in) : 300;
    this.cachedToken = {
      role: this.config.role,
      username: this.config.username,
      accessToken: body.access_token,
      expiresAtMs: Date.now() + expiresInSeconds * 1000
    };

    return this.cachedToken;
  }
}
