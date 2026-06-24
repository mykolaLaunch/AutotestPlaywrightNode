import { APIRequestContext } from '@playwright/test';

export interface LmStudioChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LmStudioChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
  retryOnMissingContent?: boolean;
}

export interface LmStudioChatCompletionResult {
  content: string;
  model?: string;
}

interface LmStudioChatCompletionResponse {
  model?: string;
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
  choices?: Array<{
    text?: string;
    finish_reason?: string;
    message?: {
      content?: unknown;
    };
    delta?: {
      content?: unknown;
    };
  }>;
  content?: unknown;
  message?: {
    content?: unknown;
  };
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
    const maxAttempts = options.retryOnMissingContent === false ? 1 : 2;
    let lastMissingContentError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.createChatCompletionOnce(messages, options);
      } catch (err) {
        if (!this.isMissingContentError(err) || attempt >= maxAttempts) {
          throw err;
        }

        lastMissingContentError = err instanceof Error ? err : new Error(String(err));
        console.warn(
          `LM Studio returned no usable completion content on attempt ${attempt}/${maxAttempts}; retrying once.`
        );
      }
    }

    throw lastMissingContentError ?? new Error('LM Studio completion failed without an error.');
  }

  private async createChatCompletionOnce(
    messages: LmStudioChatMessage[],
    options: LmStudioChatCompletionOptions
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

    const responseText = await response.text();
    const body = this.parseResponseJson(responseText);
    const content = this.extractContent(body);
    if (!content) {
      throw this.createMissingContentError(body, responseText);
    }

    return {
      content,
      model: body.model
    };
  }

  private parseResponseJson(responseText: string): LmStudioChatCompletionResponse {
    try {
      return JSON.parse(responseText) as LmStudioChatCompletionResponse;
    } catch (err) {
      throw new Error(
        `Failed to parse LM Studio response JSON: ${
          err instanceof Error ? err.message : String(err)
        }. Raw response: ${responseText.slice(0, 1000)}`
      );
    }
  }

  private extractContent(body: LmStudioChatCompletionResponse): string {
    const candidates: unknown[] = [
      body.choices?.[0]?.message?.content,
      body.choices?.[0]?.delta?.content,
      body.choices?.[0]?.text,
      body.message?.content,
      body.content
    ];

    for (const candidate of candidates) {
      const content = this.extractText(candidate);
      if (content) {
        return content;
      }
    }

    return '';
  }

  private extractText(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim();
    }

    if (Array.isArray(value)) {
      return value
        .map((item) => this.extractTextFromContentPart(item))
        .filter((item) => item.length > 0)
        .join('\n')
        .trim();
    }

    return this.extractTextFromContentPart(value);
  }

  private extractTextFromContentPart(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim();
    }

    if (!value || typeof value !== 'object') {
      return '';
    }

    const contentPart = value as Record<string, unknown>;
    for (const key of ['text', 'content', 'value']) {
      const nested = contentPart[key];
      if (typeof nested === 'string' && nested.trim().length > 0) {
        return nested.trim();
      }
    }

    return '';
  }

  private createMissingContentError(
    body: LmStudioChatCompletionResponse,
    responseText: string
  ): Error {
    const firstChoice = body.choices?.[0];
    const details = [
      body.model ? `model=${body.model}` : undefined,
      body.error?.message ? `error=${body.error.message}` : undefined,
      body.error?.type ? `errorType=${body.error.type}` : undefined,
      body.error?.code ? `errorCode=${body.error.code}` : undefined,
      firstChoice?.finish_reason ? `finishReason=${firstChoice.finish_reason}` : undefined,
      `choicesCount=${body.choices?.length ?? 0}`
    ]
      .filter((item): item is string => item !== undefined)
      .join(', ');

    const error = new Error(
      `LM Studio response did not contain usable completion content (${details}). Raw response: ${responseText.slice(0, 1000)}`
    );
    error.name = 'LmStudioMissingContentError';
    return error;
  }

  private isMissingContentError(err: unknown): boolean {
    return err instanceof Error && err.name === 'LmStudioMissingContentError';
  }
}
