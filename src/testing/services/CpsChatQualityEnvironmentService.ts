import { AuthRole } from '../../api/models/auth';
import type { LmStudioExpectedResultJudgePrecision } from '../validators/LmStudioAnswerJudge';
import { loadEnvOnce } from '../utils/envLoader';

export interface CpsLmStudioConfig {
  enabled: boolean;
  baseUrl: string;
  model: string;
  timeoutMs: number;
  expectedResultJudgePrecision: LmStudioExpectedResultJudgePrecision;
}

export interface CpsChatQualityConfig {
  apiBaseUrl: string;
  chatAuthRole: AuthRole;
  lmStudio: CpsLmStudioConfig;
}

export class CpsChatQualityEnvironmentService {
  public load(): CpsChatQualityConfig {
    loadEnvOnce();

    return {
      apiBaseUrl: process.env.API_BASE_URL ?? 'https://localhost:5199',
      chatAuthRole: (process.env.CHAT_AUTH_ROLE ?? 'admin') as AuthRole,
      lmStudio: {
        enabled: this.parseBooleanEnv(process.env.LM_STUDIO_ENABLED),
        baseUrl: process.env.LM_STUDIO_BASE_URL ?? 'http://127.0.0.1:1234/v1',
        model: process.env.LM_STUDIO_MODEL ?? 'google/gemma-4-e4b',
        timeoutMs: this.parsePositiveIntegerEnv(process.env.LM_STUDIO_TIMEOUT_MS, 60_000),
        expectedResultJudgePrecision: this.parseJudgePrecisionEnv(
          process.env.AI_JUDGE_PRECESSION ?? process.env.AI_JUDGE_PRECISION
        )
      }
    };
  }

  private parseBooleanEnv(value: string | undefined): boolean {
    return value?.trim().toLowerCase() === 'true';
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
