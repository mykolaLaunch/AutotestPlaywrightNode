import { APIRequestContext, APIResponse } from '@playwright/test';
import { ChatRequestPayload } from '../../api/models/chat';
import { ChatRepository } from '../../api/repositories/ChatRepository';
import {
  ExternalAuthTokenProvider,
  ExternalPasswordGrantAuthConfig
} from '../auth/ExternalAuthTokenProvider';

export interface ExternalAuthenticatedChatRepositoryOptions {
  apiBaseUrl: string;
  auth: ExternalPasswordGrantAuthConfig;
}

export class ExternalAuthenticatedChatRepository {
  private readonly apiBaseUrl: string;
  private readonly auth: ExternalPasswordGrantAuthConfig;
  private chatRepository?: ChatRepository;

  constructor(
    private readonly request: APIRequestContext,
    options: ExternalAuthenticatedChatRepositoryOptions
  ) {
    this.apiBaseUrl = options.apiBaseUrl;
    this.auth = options.auth;
  }

  public async sendChatRaw(payload: ChatRequestPayload): Promise<APIResponse> {
    const repository = await this.getRepository();
    return repository.sendChatRaw(payload);
  }

  public async parseChatResponse(
    response: APIResponse
  ): Promise<Awaited<ReturnType<ChatRepository['parseChatResponse']>>> {
    const repository = await this.getRepository();
    return repository.parseChatResponse(response);
  }

  private async getRepository(): Promise<ChatRepository> {
    if (this.chatRepository) {
      return this.chatRepository;
    }

    const tokenProvider = new ExternalAuthTokenProvider(this.request, this.auth);
    const roleToken = await tokenProvider.getToken();
    this.chatRepository = new ChatRepository(this.request, this.apiBaseUrl).withBearerToken(
      roleToken.accessToken
    );

    return this.chatRepository;
  }
}
