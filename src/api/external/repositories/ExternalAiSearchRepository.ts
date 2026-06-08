import { APIRequestContext } from '@playwright/test';
import { BaseApiRepository } from '../../repositories/BaseApiRepository';

export type ExternalAiSearchUserRole =
  | 'guest'
  | 'resident'
  | 'social-resident'
  | 'non-resident'
  | 'staff';

export interface ExternalAiSearchRequestOptions {
  question: string;
  userRole?: ExternalAiSearchUserRole;
  userId?: string;
}

export interface ExternalAiSearchResultsRequestOptions extends ExternalAiSearchRequestOptions {
  seeMoreCollection?: string;
}

export interface ExternalAiAutocompleteRequestOptions {
  query: string;
}

export interface ExternalAiSearchResultItem {
  title?: string | null;
  port?: string | null;
  [key: string]: unknown;
}

export interface ExternalAiSearchResultCollection {
  results?: ExternalAiSearchResultItem[];
  order?: number;
  [key: string]: unknown;
}

export type ExternalAiSearchResultsResponse = Record<string, ExternalAiSearchResultCollection>;

export interface ExternalAiAnswerSource {
  collection?: string;
  title?: string;
  url?: string;
}

export interface ExternalAiAnswerResponse {
  answer?: string;
  query?: string;
  sources?: ExternalAiAnswerSource[];
}

export class ExternalAiSearchRepository extends BaseApiRepository {
  private static readonly defaultUserRole: ExternalAiSearchUserRole = 'resident';
  private static readonly defaultUserId = '123';

  private readonly searchResultsEndpoint =
    '/navigator/wp-content/mu-plugins/navigator/api/navigator_search_api_v30_2.php';

  private readonly aiAnswerEndpoint =
    '/navigator/wp-content/mu-plugins/navigator/api/navigator_ai_answers_api.php';

  private readonly autocompleteEndpoint =
    '/navigator/wp-content/mu-plugins/navigator/api/navigator_autocomplete_api.php';

  constructor(request: APIRequestContext, baseUrl: string) {
    super(request, baseUrl.replace(/\/+$/, ''));
  }

  public async getSearchResults(
    options: ExternalAiSearchResultsRequestOptions
  ): Promise<ExternalAiSearchResultsResponse> {
    const response = await this.request.get(this.buildUrl(this.searchResultsEndpoint), {
      headers: this.getResponseTypeHeaders(true),
      params: this.buildSearchParams(options)
    });

    return this.processSuccessResponse<ExternalAiSearchResultsResponse>(response);
  }

  public async getAiAnswer(options: ExternalAiSearchRequestOptions): Promise<ExternalAiAnswerResponse> {
    const response = await this.request.get(this.buildUrl(this.aiAnswerEndpoint), {
      headers: this.getResponseTypeHeaders(true),
      params: this.buildQuestionParams(options)
    });

    return this.processSuccessResponse<ExternalAiAnswerResponse>(response);
  }

  public async getAutocomplete(options: ExternalAiAutocompleteRequestOptions): Promise<unknown> {
    const response = await this.request.get(this.buildUrl(this.autocompleteEndpoint), {
      headers: this.getResponseTypeHeaders(true),
      params: {
        q: options.query
      }
    });

    return this.processSuccessResponse<unknown>(response);
  }

  private buildUrl(endpoint: string): string {
    return `${this.baseUrl}${endpoint}`;
  }

  private buildSearchParams(options: ExternalAiSearchResultsRequestOptions): Record<string, string> {
    const params = this.buildQuestionParams(options);

    if (options.seeMoreCollection) {
      params.see_more_collection = options.seeMoreCollection;
    }

    return params;
  }

  private buildQuestionParams(options: ExternalAiSearchRequestOptions): Record<string, string> {
    return {
      q: options.question,
      user_role: options.userRole ?? ExternalAiSearchRepository.defaultUserRole,
      user_id: options.userId ?? ExternalAiSearchRepository.defaultUserId
    };
  }
}
