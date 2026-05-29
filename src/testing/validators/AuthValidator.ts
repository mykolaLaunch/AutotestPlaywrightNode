import { AuthConfigResponse, AuthMeResponse, AuthModeResponse, AuthRole } from '../../api/models/auth';
import { RoleToken } from '../auth/AuthTokenProvider';
import { ValidationResult } from './ValidationResult';

export class AuthValidator {
  public validateModeStatus(status: number): ValidationResult {
    const errors: string[] = [];
    if (status !== 200) {
      errors.push(`/auth/mode expected HTTP 200, got ${status}.`);
    }
    return { errors };
  }

  public validateCorporateMode(body: AuthModeResponse | null): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/auth/mode response body was not parsed.');
      return { errors };
    }
    if (body.mode !== 'Corporate') {
      errors.push(`/auth/mode expected mode=Corporate, got ${String(body.mode)}.`);
    }
    return { errors };
  }

  public validateConfigStatus(status: number): ValidationResult {
    const errors: string[] = [];
    if (status !== 200) {
      errors.push(`/auth/config expected HTTP 200 in Corporate mode, got ${status}.`);
    }
    return { errors };
  }

  public validateConfigBody(body: AuthConfigResponse | null): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/auth/config response body was not parsed.');
      return { errors };
    }
    if (typeof body.authority !== 'string' || body.authority.trim().length === 0) {
      errors.push('/auth/config expected non-empty authority.');
    }
    if (typeof body.clientId !== 'string' || body.clientId.trim().length === 0) {
      errors.push('/auth/config expected non-empty clientId.');
    }
    return { errors };
  }

  public validateConfigClientId(
    body: AuthConfigResponse | null,
    expectedClientId: string | undefined
  ): ValidationResult {
    const errors: string[] = [];
    if (!expectedClientId || expectedClientId.trim().length === 0) {
      errors.push('AUTH_CLIENT_ID is required for /auth/config clientId validation.');
      return { errors };
    }
    if (!body) {
      errors.push('/auth/config response body was not parsed.');
      return { errors };
    }
    if (body.clientId !== expectedClientId) {
      errors.push(`/auth/config expected clientId=${expectedClientId}, got ${String(body.clientId)}.`);
    }
    return { errors };
  }

  public validateConfigAuthorityMatchesTokenUrl(
    body: AuthConfigResponse | null,
    tokenUrl: string | undefined
  ): ValidationResult {
    const errors: string[] = [];
    if (!tokenUrl || tokenUrl.trim().length === 0) {
      errors.push('AUTH_TOKEN_URL is required for /auth/config authority validation.');
      return { errors };
    }
    if (!body) {
      errors.push('/auth/config response body was not parsed.');
      return { errors };
    }

    const authority = body.authority?.replace(/\/+$/, '');
    if (!authority) {
      errors.push('/auth/config expected non-empty authority.');
      return { errors };
    }

    if (!tokenUrl.startsWith(`${authority}/`)) {
      errors.push(`/auth/config authority=${authority} does not match AUTH_TOKEN_URL=${tokenUrl}.`);
    }
    return { errors };
  }

  public validateRoleToken(token: RoleToken, expectedRole: AuthRole): ValidationResult {
    const errors: string[] = [];
    if (token.role !== expectedRole) {
      errors.push(`Expected token role=${expectedRole}, got ${token.role}.`);
    }
    if (typeof token.username !== 'string' || token.username.trim().length === 0) {
      errors.push(`Expected non-empty username metadata for role=${expectedRole}.`);
    }
    if (typeof token.accessToken !== 'string' || token.accessToken.trim().length === 0) {
      errors.push(`Expected non-empty access token for role=${expectedRole}.`);
    }
    if (!Number.isFinite(token.expiresAtMs) || token.expiresAtMs <= Date.now()) {
      errors.push(`Expected future token expiry for role=${expectedRole}.`);
    }
    return { errors };
  }

  public validateMeStatus(status: number, role: AuthRole): ValidationResult {
    const errors: string[] = [];
    if (status !== 200) {
      errors.push(`/auth/me expected HTTP 200 for role=${role}, got ${status}.`);
    }
    return { errors };
  }

  public validateMeBody(
    body: AuthMeResponse | null,
    expectedRole: AuthRole,
    expectedUsername: string
  ): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push(`/auth/me response body was not parsed for role=${expectedRole}.`);
      return { errors };
    }

    if (typeof body.id !== 'string' || body.id.trim().length === 0) {
      errors.push(`/auth/me expected non-empty id for role=${expectedRole}.`);
    }

    if (!Array.isArray(body.roles)) {
      errors.push(`/auth/me expected roles array for role=${expectedRole}.`);
    } else if (!body.roles.includes(expectedRole)) {
      errors.push(
        `/auth/me expected roles to include ${expectedRole} for username=${expectedUsername}, got [${body.roles.join(', ')}].`
      );
    }

    return { errors };
  }

  public validateAdminIdentityContract(body: AuthMeResponse | null): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/auth/me response body was not parsed for admin identity contract.');
      return { errors };
    }

    if (typeof body.id !== 'string' || body.id.trim().length === 0) {
      errors.push('/auth/me expected non-empty id for admin.');
    }
    if (typeof body.principalId !== 'string' || body.principalId.trim().length === 0) {
      errors.push('/auth/me expected non-empty principalId for admin.');
    }
    if (!Array.isArray(body.roles)) {
      errors.push('/auth/me expected roles array for admin.');
    } else if (!body.roles.includes('admin')) {
      errors.push(`/auth/me expected admin roles to include admin, got [${body.roles.join(', ')}].`);
    }
    if (!Array.isArray(body.groups)) {
      errors.push('/auth/me expected groups array for admin.');
    }
    return { errors };
  }

  public validateUnauthorizedStatus(status: number, endpoint: string): ValidationResult {
    const errors: string[] = [];
    if (status !== 401) {
      errors.push(`${endpoint} expected HTTP 401 without auth in Corporate mode, got ${status}.`);
    }
    return { errors };
  }

  public validateForbiddenStatus(status: number, endpoint: string, role: AuthRole): ValidationResult {
    const errors: string[] = [];
    if (status !== 403) {
      errors.push(`${endpoint} expected HTTP 403 for role=${role}, got ${status}.`);
    }
    return { errors };
  }
}
