import { APIRequestContext } from '@playwright/test';

export interface LmStudioChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LmStudioChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
}

export interface LmStudioChatCompletionResult {
  content: string;
  model?: string;
}

interface LmStudioChatCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export class LmStudioRepository {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly request: APIRequestContext,
    baseUrl: string,
    model: string,
    timeoutMs: number
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  public async createChatCompletion(
    messages: LmStudioChatMessage[],
    options: LmStudioChatCompletionOptions = {}
  ): Promise<LmStudioChatCompletionResult> {
    const response = await this.request.post(`${this.baseUrl}/chat/completions`, {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      timeout: this.timeoutMs,
      data: {
        model: this.model,
        messages,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 160
      }
    });

    if (!response.ok()) {
      const responseText = await response.text();
      throw new Error(
        `LM Studio request failed with status ${response.status()}: ${responseText.slice(0, 1000)}`
      );
    }

    const body = (await response.json()) as LmStudioChatCompletionResponse;
    const content = body.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('LM Studio response did not contain choices[0].message.content.');
    }

    return {
      content,
      model: body.model
    };
  }
}
