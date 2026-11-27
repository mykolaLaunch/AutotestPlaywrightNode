export interface ChatRequestPayload {
  query: string;
  model: string;
  attachmentIds?: number[];
  includeAnswerLog?: boolean;
  sessionId?: number;
}

export interface ChatCitation {
  dataItemType: string | null;
  graphId: string | null;
  source: string | null;
  externalId: string | null;
  titleOrSubject: string | null;
  createdAtUtc: string | null;
  snippet: string | null;
  collectionType: string | null;
  collectionName: string | null;
  authorDisplay: string | null;
  authorEmail: string | null;
  labels: unknown;
}

export interface ChatRetrievalChunk {
  chunkId: string;
  score: number;
  textPreview: string;
  dataItem: {
    graphId: string;
    source: string;
    externalId: string;
    dataItemType: string;
    titleOrSubject: string | null;
    createdAtUtc: string;
  };
  entities: Array<{
    label: string;
    key: string;
    display: string;
  }>;
}

export interface ChatTokenComponentUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cacheCreationInputTokens?: number;
  cacheReadInputTokens?: number;
  webSearchRequests?: number;
  reasoningTokens?: number;
}

export interface ChatTokenUsage {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  categorizer?: ChatTokenComponentUsage | null;
  planner?: ChatTokenComponentUsage | null;
  agents?: ChatTokenComponentUsage | null;
  answer?: ChatTokenComponentUsage | null;
  action?: ChatTokenComponentUsage | null;
  fanOut?: ChatTokenComponentUsage | null;
  fanOutRetry?: ChatTokenComponentUsage | null;
  totalCacheCreationInputTokens?: number;
  totalCacheReadInputTokens?: number;
  totalWebSearchRequests?: number;
  totalReasoningTokens?: number;
}

export interface ChatComponentConfig {
  provider?: string | null;
  model?: string | null;
  thinkingLevel?: string | null;
  webSearch?: boolean | null;
}

export interface ChatAnswerLog {
  originalQuery: string;
  rewrittenQuery?: string;
  steps?: Array<{
    id: string;
    type: string;
    searchQuery?: string | null;
    instruction?: string | null;
    dependsOn?: string | null;
    retrieveKind?: string | null;
    retrieveLimit?: number | null;
    sources?: string[] | null;
    dataItemTypes?: string[] | null;
    time?: string | null;
    filters?: unknown;
    entities?: unknown;
    groupBy?: string | null;
  }>;
  stepResults?: Array<{
    stepId: string;
    stepType: string;
    chunkCount?: number | null;
    dataItemCount?: number | null;
    textPreview?: string | null;
    elapsedMs?: number | null;
    failed?: boolean | null;
    resolvedSearchQuery?: string | null;
    dataItems?: Array<{
      source: string;
      dataItemType: string;
      titleOrSubject?: string | null;
      createdAtUtc?: string | null;
    }> | null;
  }>;
  retrieval?: {
    totalChunks?: number;
    totalDataItems?: number;
    chunks?: ChatRetrievalChunk[];
  };
  timing?: {
    planMs?: number;
    searchMs?: number;
    retrievalTotalMs?: number;
    llmMs?: number;
    totalMs?: number;
    llmFirstTokenMs?: number | null;
  };
  tokenUsage?: ChatTokenUsage;
  modelSelection?: {
    modelSelected?: string | null;
  };
  config?: {
    categorizer?: ChatComponentConfig | null;
    agent?: ChatComponentConfig | null;
    answer?: ChatComponentConfig | null;
    action?: ChatComponentConfig | null;
    fanOutRetry?: ChatComponentConfig | null;
  };
  responseSource?: string;
  resolvedStrategy?: string;
  reasoningContext?: string | null;
}

export interface ChatResponse {
  answer: string;
  citations: ChatCitation[];
  sessionId: number;
  userMessageId?: number;
  assistantMessageId?: number;
  createdAtUtc?: string;
  answerLog?: ChatAnswerLog;
}
