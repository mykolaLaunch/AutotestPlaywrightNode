import { APIRequestContext, APIResponse } from '@playwright/test';
import { AuthRole } from '../../api/models/auth';
import { ChatRequestPayload } from '../../api/models/chat';
import { ChatRepository } from '../../api/repositories/ChatRepository';
import { AuthTokenProvider } from '../auth/AuthTokenProvider';

export interface AuthenticatedChatRepositoryOptions {
  apiBaseUrl: string;
  role: AuthRole;
  allowedRoles?: AuthRole[];
}

export class AuthenticatedChatRepository {
  private readonly apiBaseUrl: string;
  private readonly role: AuthRole;
  private readonly allowedRoles: AuthRole[];
  private chatRepository?: ChatRepository;

  constructor(
    private readonly request: APIRequestContext,
    options: AuthenticatedChatRepositoryOptions
  ) {
    this.apiBaseUrl = options.apiBaseUrl;
    this.role = options.role;
    this.allowedRoles = options.allowedRoles ?? ['admin', 'manager', 'user'];
    this.assertAllowedRole();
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

    const tokenProvider = new AuthTokenProvider(this.request);
    const roleToken = await tokenProvider.getToken(this.role);
    this.chatRepository = new ChatRepository(this.request, this.apiBaseUrl).withBearerToken(
      roleToken.accessToken
    );

    return this.chatRepository;
  }

  private assertAllowedRole(): void {
    if (this.allowedRoles.includes(this.role)) {
      return;
    }

    throw new Error(
      `CHAT_AUTH_ROLE=${this.role} cannot call POST /chat. Use one of: ${this.allowedRoles.join(', ')}.`
    );
  }
}
