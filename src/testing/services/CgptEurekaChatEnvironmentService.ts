import { AuthRole } from '../../api/models/auth';
import { ExternalPasswordGrantAuthConfig } from '../auth/ExternalAuthTokenProvider';
import type { LmStudioExpectedResultJudgePrecision } from '../validators/LmStudioAnswerJudge';
import { loadEnvOnce } from '../utils/envLoader';

export interface CgptEurekaLmStudioConfig {
  baseUrl: string;
  model: string;
  timeoutMs: number;
  expectedResultJudgePrecision: LmStudioExpectedResultJudgePrecision;
}

export interface CgptEurekaChatConfig {
  apiBaseUrl: string;
  auth: ExternalPasswordGrantAuthConfig;
  lmStudio: CgptEurekaLmStudioConfig;
}

export class CgptEurekaChatEnvironmentService {
  public load(): CgptEurekaChatConfig {
    loadEnvOnce();

    const role: AuthRole = 'user';

    return {
      apiBaseUrl: this.requireEnv('API_EXTERNAL_URL'),
      auth: {
        role,
        tokenUrl: this.requireEnv('AUTH_TOKEN_EXTERNAL_URL'),
        clientId: this.requireEnv('AUTH_CLIENT_ID'),
        scope: process.env.AUTH_SCOPE ?? 'openid',
        grantType: process.env.AUTH_TOKEN_GRANT_TYPE ?? 'password',
        username: this.requireEnv('AUTH_EXTERNAL_USER_USERNAME'),
        password: this.requireEnv('AUTH_EXTERNAL_USER_PASSWORD')
      },
      lmStudio: {
        baseUrl: process.env.LM_STUDIO_BASE_URL ?? 'http://127.0.0.1:1234/v1',
        model: process.env.LM_STUDIO_MODEL ?? 'google/gemma-4-e4b',
        timeoutMs: this.parsePositiveIntegerEnv(process.env.LM_STUDIO_TIMEOUT_MS, 60_000),
        expectedResultJudgePrecision: this.parseJudgePrecisionEnv(
          process.env.AI_JUDGE_PRECESSION ?? process.env.AI_JUDGE_PRECISION
        )
      }
    };
  }

  private requireEnv(name: string): string {
    const value = process.env[name];
    if (!value || value.trim().length === 0) {
      throw new Error(`Missing required env variable: ${name}`);
    }

    return value;
  }

  private parsePositiveIntegerEnv(value: string | undefined, fallback: number): number {
    if (!value) return fallback;

    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  private parseJudgePrecisionEnv(
    value: string | undefined
  ): LmStudioExpectedResultJudgePrecision {
    if (!value) return 3;

    const parsed = Number.parseInt(value, 10);
    return parsed === 0 || parsed === 1 || parsed === 2 || parsed === 3 || parsed === 4
      ? parsed
      : 3;
  }
}
