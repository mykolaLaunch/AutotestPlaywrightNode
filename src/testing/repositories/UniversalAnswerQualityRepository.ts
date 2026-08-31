import { APIRequestContext } from '@playwright/test';
import { ChatRequestPayload, ChatResponse } from '../../api/models/chat';
import {
  ExternalAiAnswerResponse,
  ExternalAiSearchRepository
} from '../../api/external/repositories/ExternalAiSearchRepository';
import { AuthenticatedChatRepository } from './AuthenticatedChatRepository';
import { ExternalAuthenticatedChatRepository } from './ExternalAuthenticatedChatRepository';
import {
  UniversalAnswerQualityConfig,
  UniversalAnswerQualityTarget
} from '../services/UniversalAnswerQualityEnvironmentService';

export interface UniversalAnswerQualityCase {
  caseId: string;
  title?: string;
  question: string;
  expectedResult: string;
  source?: string;
}

export interface UniversalAnswerQualityAnswerResult {
  target: UniversalAnswerQualityTarget;
  targetDisplayName: string;
  sentQuestion: string;
  answer: string;
  authRole?: string;
  responseStatus?: number;
  responseBody: ChatResponse | ExternalAiAnswerResponse | null;
  errors: string[];
}

export class UniversalAnswerQualityRepository {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: UniversalAnswerQualityConfig
  ) {}

  public async getAnswer(
    testCase: UniversalAnswerQualityCase
  ): Promise<UniversalAnswerQualityAnswerResult> {
    if (this.config.target === 'matanga') {
      return this.getMatangaAnswer(testCase);
    }

    if (this.config.target === 'cgpt') {
      return this.getCgptAnswer(testCase);
    }

    return this.getExternalAiSearchAnswer(testCase);
  }

  private async getMatangaAnswer(
    testCase: UniversalAnswerQualityCase
  ): Promise<UniversalAnswerQualityAnswerResult> {
    const repository = new AuthenticatedChatRepository(this.request, {
      apiBaseUrl: this.config.matanga.apiBaseUrl,
      role: this.config.matanga.chatAuthRole
    });

    return this.getChatAnswer(testCase, repository, this.config.matanga.chatAuthRole);
  }

  private async getCgptAnswer(
    testCase: UniversalAnswerQualityCase
  ): Promise<UniversalAnswerQualityAnswerResult> {
    const repository = new ExternalAuthenticatedChatRepository(this.request, {
      apiBaseUrl: this.config.cgpt.apiBaseUrl,
      auth: this.config.cgpt.auth
    });

    return this.getChatAnswer(testCase, repository, this.config.cgpt.auth.role);
  }

  private async getChatAnswer(
    testCase: UniversalAnswerQualityCase,
    repository: AuthenticatedChatRepository | ExternalAuthenticatedChatRepository,
    authRole: string
  ): Promise<UniversalAnswerQualityAnswerResult> {
    const payload: ChatRequestPayload = {
      query: testCase.question,
      model: 'anthropic/claude-haiku-4-5-20251001',
      includeAnswerLog: true
    };
    const errors: string[] = [];
    const responseRaw = await repository.sendChatRaw(payload);

    if (!responseRaw.ok()) {
      const responseText = await responseRaw.text();
      errors.push(
        `POST /chat failed for target=${this.config.targetDisplayName}, role=${authRole}, status=${responseRaw.status()}: ${responseText}`
      );
      return {
        target: this.config.target,
        targetDisplayName: this.config.targetDisplayName,
        sentQuestion: payload.query,
        answer: '',
        authRole,
        responseStatus: responseRaw.status(),
        responseBody: null,
        errors
      };
    }

    const parsed = await repository.parseChatResponse(responseRaw);
    errors.push(...parsed.errors);

    return {
      target: this.config.target,
      targetDisplayName: this.config.targetDisplayName,
      sentQuestion: payload.query,
      answer: parsed.body?.answer?.trim() ?? '',
      authRole,
      responseStatus: responseRaw.status(),
      responseBody: parsed.body,
      errors
    };
  }

  private async getExternalAiSearchAnswer(
    testCase: UniversalAnswerQualityCase
  ): Promise<UniversalAnswerQualityAnswerResult> {
    const repository = new ExternalAiSearchRepository(
      this.request,
      this.config.externalAiSearch.baseUrl
    );
    const responseBody = await repository.getAiAnswer({ question: testCase.question });

    return {
      target: this.config.target,
      targetDisplayName: this.config.targetDisplayName,
      sentQuestion: testCase.question,
      answer: responseBody.answer?.trim() ?? '',
      responseBody,
      errors: []
    };
  }
}
