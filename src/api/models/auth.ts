export type AuthRole = 'admin' | 'manager' | 'user' | 'viewer';

export interface AuthModeResponse {
  mode: 'Local' | 'Corporate' | string;
}

export interface AuthConfigResponse {
  authority: string;
  clientId: string;
}

export interface AuthMeResponse {
  id: string;
  principalId: string;
  email: string | null;
  displayName: string | null;
  roles: string[];
  groups: string[];
}

export interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
  refresh_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}
