import { APIRequestContext } from '@playwright/test';
import { AuthRole, TokenResponse } from '../../api/models/auth';
import { loadEnvOnce } from '../utils/envLoader';

export interface RoleToken {
  role: AuthRole;
  username: string;
  accessToken: string;
  expiresAtMs: number;
}

interface CachedRoleToken {
  token: RoleToken;
}

export class AuthTokenProvider {
  private readonly request: APIRequestContext;
  private readonly tokenUrl: string;
  private readonly clientId: string;
  private readonly scope: string;
  private readonly grantType: string;
  private readonly cache = new Map<AuthRole, CachedRoleToken>();

  constructor(request: APIRequestContext) {
    loadEnvOnce();
    this.request = request;
    this.tokenUrl = this.requireEnv('AUTH_TOKEN_URL');
    this.clientId = this.requireEnv('AUTH_CLIENT_ID');
    this.scope = process.env.AUTH_SCOPE ?? 'openid';
    this.grantType = process.env.AUTH_TOKEN_GRANT_TYPE ?? 'password';
  }

  public async getToken(role: AuthRole): Promise<RoleToken> {
    const cached = this.cache.get(role);
    if (cached && cached.token.expiresAtMs > Date.now() + 30_000) {
      return cached.token;
    }

    const username = this.requireEnv(`AUTH_${role.toUpperCase()}_USERNAME`);
    const password = this.getPassword(role);

    const response = await this.request.post(this.tokenUrl, {
      form: {
        grant_type: this.grantType,
        client_id: this.clientId,
        username,
        password,
        scope: this.scope
      }
    });

    let body: TokenResponse;
    try {
      body = (await response.json()) as TokenResponse;
    } catch (err) {
      throw new Error(
        `Failed to parse token response for role=${role}, status=${response.status()}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }

    if (!response.ok() || !body.access_token) {
      const details = body.error_description ?? body.error ?? 'no access_token in response';
      throw new Error(`Failed to get token for role=${role}, status=${response.status()}: ${details}`);
    }

    const expiresInSeconds = Number.isFinite(body.expires_in) ? Number(body.expires_in) : 300;
    const token: RoleToken = {
      role,
      username,
      accessToken: body.access_token,
      expiresAtMs: Date.now() + expiresInSeconds * 1000
    };
    this.cache.set(role, { token });
    return token;
  }

  private getPassword(role: AuthRole): string {
    const rolePassword = process.env[`AUTH_${role.toUpperCase()}_PASSWORD`];
    if (rolePassword) return rolePassword;
    return this.requireEnv('AUTH_DEFAULT_PASSWORD');
  }

  private requireEnv(name: string): string {
    const value = process.env[name];
    if (!value || value.trim().length === 0) {
      throw new Error(`Missing required env variable: ${name}`);
    }
    return value;
  }
}
