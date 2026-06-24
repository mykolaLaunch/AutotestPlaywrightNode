import { AuthRole } from '../../api/models/auth';
import { ExternalPasswordGrantAuthConfig } from '../auth/ExternalAuthTokenProvider';
import { loadEnvOnce } from '../utils/envLoader';
import type { LmStudioExpectedResultJudgePrecision } from '../validators/LmStudioAnswerJudge';

export type UniversalAnswerQualityTarget = 'matanga' | 'cgpt' | 'external-ai-search';

export interface UniversalAnswerQualityLmStudioConfig {
  baseUrl: string;
  model: string;
  timeoutMs: number;
  expectedResultJudgePrecision: LmStudioExpectedResultJudgePrecision;
}

export interface UniversalAnswerQualityMatangaConfig {
  displayName: 'Matanga local';
  apiBaseUrl: string;
  chatAuthRole: AuthRole;
}

export interface UniversalAnswerQualityCgptConfig {
  displayName: 'ConciergeGPT';
  apiBaseUrl: string;
  auth: ExternalPasswordGrantAuthConfig;
}

export interface UniversalAnswerQualityExternalAiSearchConfig {
  displayName: 'External AI Search';
  baseUrl: string;
}

export interface UniversalAnswerQualityConfig {
  target: UniversalAnswerQualityTarget;
  targetDisplayName: string;
  matanga: UniversalAnswerQualityMatangaConfig;
  cgpt: UniversalAnswerQualityCgptConfig;
  externalAiSearch: UniversalAnswerQualityExternalAiSearchConfig;
  lmStudio: UniversalAnswerQualityLmStudioConfig;
}

export class UniversalAnswerQualityEnvironmentService {
  public load(target: UniversalAnswerQualityTarget): UniversalAnswerQualityConfig {
    loadEnvOnce();

    const role: AuthRole = 'user';
    const isCgptTarget = target === 'cgpt';
    const matanga: UniversalAnswerQualityMatangaConfig = {
      displayName: 'Matanga local',
      apiBaseUrl: process.env.API_BASE_URL ?? 'https://localhost:5199',
      chatAuthRole: (process.env.CHAT_AUTH_ROLE ?? 'admin') as AuthRole
    };
    const cgpt: UniversalAnswerQualityCgptConfig = {
      displayName: 'ConciergeGPT',
      apiBaseUrl: this.readEnv('API_EXTERNAL_URL', isCgptTarget),
      auth: {
        role,
        tokenUrl: this.readEnv('AUTH_TOKEN_EXTERNAL_URL', isCgptTarget),
        clientId: this.readEnv('AUTH_CLIENT_ID', isCgptTarget),
        scope: process.env.AUTH_SCOPE ?? 'openid',
        grantType: process.env.AUTH_TOKEN_GRANT_TYPE ?? 'password',
        username: this.readEnv('AUTH_EXTERNAL_USER_USERNAME', isCgptTarget),
        password: this.readEnv('AUTH_EXTERNAL_USER_PASSWORD', isCgptTarget)
      }
    };
    const externalAiSearch: UniversalAnswerQualityExternalAiSearchConfig = {
      displayName: 'External AI Search',
      baseUrl: (process.env.EXTERNAL_AI_SEARCH_BASE_URL ?? 'https://myworldnavigator.com').trim()
    };

    return {
      target,
      targetDisplayName: this.getTargetDisplayName(target, matanga, cgpt, externalAiSearch),
      matanga,
      cgpt,
      externalAiSearch,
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

  private getTargetDisplayName(
    target: UniversalAnswerQualityTarget,
    matanga: UniversalAnswerQualityMatangaConfig,
    cgpt: UniversalAnswerQualityCgptConfig,
    externalAiSearch: UniversalAnswerQualityExternalAiSearchConfig
  ): string {
    if (target === 'matanga') return matanga.displayName;
    if (target === 'cgpt') return cgpt.displayName;
    return externalAiSearch.displayName;
  }

  private readEnv(name: string, required: boolean): string {
    const value = process.env[name];
    if (!value || value.trim().length === 0) {
      if (!required) {
        return '';
      }

      throw new Error(`Missing required env variable: ${name}`);
    }

    return value.trim();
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
