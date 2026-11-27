import { APIRequestContext, APIResponse } from '@playwright/test';
import { readFile, stat } from 'node:fs/promises';
import { test, expect } from '../testLogger';
import { AuthRepository } from '../../src/api/repositories/AuthRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { DBTool } from '../../src/db/DBTool';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';

interface MessageRow {
  id: string | number;
  session_id: string | number;
  owner_id: string;
  answer_revision: number;
  role: string;
  status: string;
}

interface FeedbackRow {
  owner_id: string;
  message_id: string | number;
  verdict: string;
  answer_revision: number;
  dirty: boolean;
}

interface FeedbackResponse {
  accepted: boolean;
  superseded: boolean;
  storedRevision?: number;
}

interface RegenerateResponse {
  sessionId: number;
  assistantMessageId: number;
  answerRevision: number;
}

class FeedbackDb extends DBTool {
  async message(): Promise<MessageRow[]> {
    return this.selectAction<MessageRow>(`
      SELECT id, session_id, owner_id, answer_revision, role, status
      FROM chat.message WHERE id = 814
    `);
  }

  async latestAssistantId(sessionId: number): Promise<number | null> {
    const rows = await this.selectAction<{ id: string | number }>(`
      SELECT id FROM chat.message
      WHERE session_id = ${sessionId} AND role = 'assistant'
      ORDER BY id DESC LIMIT 1
    `);
    return rows[0] ? numericId(rows[0].id) : null;
  }

  async feedback(ownerId: string): Promise<FeedbackRow[]> {
    const escapedOwnerId = ownerId.replace(/'/g, "''");
    const rows = await this.selectAction<FeedbackRow>(`
      SELECT owner_id, message_id, verdict, answer_revision, dirty
      FROM chat.message_feedback
      WHERE message_id = 814 AND owner_id = '${escapedOwnerId}'
    `);
    return rows.map((row) => ({ ...row, message_id: numericId(row.message_id) }));
  }
}

loadEnvOnce();
const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
const messageId = 814;

function log(stage: string, details: Record<string, unknown>): void {
  console.info(`[chat-feedback] ${stage}: ${JSON.stringify(details)}`);
}

function feedbackSummary(rows: FeedbackRow[], ownerId: string): Record<string, unknown> {
  return {
    count: rows.length,
    rows: rows.map((row) => ({
      messageId: row.message_id,
      ownerMatches: row.owner_id === ownerId,
      verdict: row.verdict,
      answerRevision: row.answer_revision,
      dirty: row.dirty
    }))
  };
}

function numericId(value: string | number): number {
  const id = Number(value);
  expect(Number.isSafeInteger(id), `Invalid database ID: ${value}`).toBe(true);
  return id;
}

async function jsonResponse<T>(response: APIResponse): Promise<T> {
  expect(response.status(), `Expected HTTP 200, got ${response.status()}`).toBe(200);
  return response.json() as Promise<T>;
}

async function corporateContext(request: APIRequestContext): Promise<{ headers: Record<string, string>; ownerId: string }> {
  const configuredToken = process.env.CHAT_FEEDBACK_ACCESS_TOKEN?.trim().replace(/^Bearer\s+/i, '');
  log('Corporate authentication', { role: 'admin', source: configuredToken ? 'CHAT_FEEDBACK_ACCESS_TOKEN' : 'AuthTokenProvider' });
  const accessToken = configuredToken || (await new AuthTokenProvider(request).getToken('admin')).accessToken;
  const auth = new AuthRepository(request, apiBaseUrl).withBearerToken(accessToken);
  const mode = await jsonResponse<{ mode: string }>(await auth.getModeRaw());
  log('GET /auth/mode', { mode: mode.mode });
  expect(mode.mode).toBe('Corporate');
  const me = await jsonResponse<{ id: string; roles: string[] }>(await auth.getMeRaw());
  log('GET /auth/me', { hasUserEntityId: Boolean(me.id), roles: me.roles });
  expect(me.roles.map((role) => role.toLowerCase())).toContain('admin');
  return {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    ownerId: me.id
  };
}

async function submitFeedback(
  request: APIRequestContext,
  headers: Record<string, string>,
  verdict: 'up' | 'down',
  answerRevision: number,
  caseId: string
): Promise<FeedbackResponse> {
  log(`${caseId} POST feedback request`, { messageId, verdict, answerRevision, comment: 'QA2309' });
  const result = await jsonResponse<FeedbackResponse>(await request.post(`${apiBaseUrl}/chat/messages/${messageId}/feedback`, {
    headers,
    data: { verdict, answerRevision, comment: 'QA2309' }
  }));
  log(`${caseId} POST feedback response`, {
    accepted: result.accepted,
    superseded: result.superseded,
    storedRevision: result.storedRevision
  });
  return result;
}

interface StreamEvent {
  type: string;
  data: string;
}

function parseStream(body: string): StreamEvent[] {
  return body.replace(/\r\n/g, '\n').split(/\n\s*\n/).flatMap((frame) => {
    const lines = frame.split('\n');
    const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart());
    if (data.length === 0) return [];
    const event = lines.find((line) => line.startsWith('event:'));
    return [{ type: event ? event.slice(6).trim() : 'message', data: data.join('\n') }];
  });
}

function streamJson(event: StreamEvent): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(event.data);
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function streamAnswer(events: StreamEvent[]): string {
  return events.filter((event) => event.type === 'message' && event.data !== '[DONE]').map((event) => {
    const json = streamJson(event);
    if (!json) return event.data;
    for (const key of ['content', 'text', 'delta', 'message']) {
      if (typeof json[key] === 'string') return json[key] as string;
    }
    return '';
  }).join('');
}

function streamCitations(events: StreamEvent[]): Record<string, unknown>[] {
  return events.flatMap((event) => {
    const json = streamJson(event);
    if (!json) return [];
    const citations = Array.isArray(json.citations) ? json.citations : event.type === 'citation' ? [json] : [];
    return citations.filter((citation): citation is Record<string, unknown> =>
      Boolean(citation) && typeof citation === 'object' && !Array.isArray(citation));
  });
}

test('S29-17: local-files directive stays separate from disconnected server-files', async ({ request, baseURL }) => {
  test.skip(process.env.S29_17_FIXTURE_READY !== 'true' || !process.env.S29_17_USER_ID,
    'Blocked: confirm one local-files source, no file-system source, indexed QA29-LOCAL.txt with violet harbor 291, and a successful UI answer; set S29_17_FIXTURE_READY=true and S29_17_USER_ID.');
  test.skip(!process.env.S29_17_ACCESS_TOKEN,
    'Blocked: set S29_17_ACCESS_TOKEN for the confirmed dedicated fixture user.');

  const token = process.env.S29_17_ACCESS_TOKEN!.trim().replace(/^Bearer\s+/i, '');
  const auth = new AuthRepository(request, baseURL ?? apiBaseUrl).withBearerToken(token);
  const meResponse = await auth.getMeRaw();
  test.skip(meResponse.status() === 401 || meResponse.status() === 403,
    'Blocked: the S29-17 fixture user has no valid Corporate authorization.');
  const me = await jsonResponse<{ id: string; roles: string[] }>(meResponse);
  expect(me.id, 'The token must belong to the confirmed fixture user').toBe(process.env.S29_17_USER_ID);
  expect(me.roles.some((role) => ['user', 'manager', 'admin'].includes(role.toLowerCase())),
    'The fixture user needs a ChatWrite role').toBe(true);

  const headers = { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' };
  const url = `${baseURL ?? apiBaseUrl}/chat/stream`;
  const existing = await request.post(url, {
    data: { query: '@include:local-files What phrase is in QA29-LOCAL.txt?' }, headers
  });
  expect(existing.status()).toBe(200);
  expect(existing.headers()['content-type']).toContain('text/event-stream');
  const existingEvents = parseStream(await existing.text());
  const existingSession = streamJson(existingEvents[0]);
  log('S29-17 local-files', { sessionId: existingSession?.sessionId, status: existing.status(),
    eventTypes: existingEvents.map((event) => event.type) });
  expect(existingEvents[0]?.type).toBe('session');
  expect(existingSession?.sessionId).toBeTruthy();
  expect(existingSession?.assistantMessageId).toBeTruthy();
  expect(existingSession?.answerRevision).toEqual(expect.any(Number));
  expect(existingEvents.some((event) => event.data === '[DONE]')).toBe(true);
  expect(existingEvents.some((event) => event.type === 'error')).toBe(false);
  expect(streamAnswer(existingEvents).includes('violet harbor 291'),
    'The local-files answer must contain the exact fixture phrase').toBe(true);
  for (const citation of streamCitations(existingEvents)) {
    expect(['externalId', 'titleOrSubject', 'title', 'fileName', 'path']
      .some((key) => typeof citation[key] === 'string' && (citation[key] as string).includes('QA29-LOCAL.txt')),
    'Every returned citation must refer to QA29-LOCAL.txt').toBe(true);
  }

  const disconnected = await request.post(url, {
    data: { query: '@include:server-files What phrase is in QA29-LOCAL.txt?' }, headers
  });
  expect(disconnected.status()).toBe(200);
  expect(disconnected.headers()['content-type']).toContain('text/event-stream');
  const disconnectedEvents = parseStream(await disconnected.text());
  const disconnectedSession = streamJson(disconnectedEvents[0]);
  const error = disconnectedEvents.find((event) => event.type === 'error');
  const errorMessage = streamJson(error ?? { type: '', data: '' })?.message;
  log('S29-17 server-files', { sessionId: disconnectedSession?.sessionId, status: disconnected.status(),
    eventTypes: disconnectedEvents.map((event) => event.type),
    error: typeof errorMessage === 'string' && errorMessage.includes("No connected source named 'file-system'")
      ? "No connected source named 'file-system'" : 'unexpected error' });
  expect(disconnectedEvents[0]?.type).toBe('session');
  expect(disconnectedSession?.sessionId).toBeTruthy();
  expect(disconnectedSession?.assistantMessageId).toBeTruthy();
  expect(disconnectedSession?.answerRevision).toEqual(expect.any(Number));
  expect(disconnectedEvents.some((event) => event.data === '[DONE]')).toBe(true);
  expect(error).toBeTruthy();
  expect(typeof errorMessage === 'string' && errorMessage.includes("No connected source named 'file-system'"))
    .toBe(true);
  expect(streamAnswer(disconnectedEvents).includes('violet harbor 291'),
    'The disconnected source must not use the local-files answer').toBe(false);
});

test('S30-19: rerank benchmark returns chunks twice and checks the hop-cap warning when logged', async ({ request }) => {
  const logPath = process.env.S30_19_LOG_PATH;
  if (logPath) {
    expect((await stat(logPath)).isFile(), 'S30_19_LOG_PATH must name a file').toBe(true);
  }

  const bearer = process.env.LAUNCHAI_API_TOKEN?.trim();
  const apiKey = process.env.LAUNCHAI_API_KEY?.trim();
  expect(Boolean(bearer && apiKey), 'Use only one of LAUNCHAI_API_TOKEN and LAUNCHAI_API_KEY').toBe(false);
  const headers: Record<string, string> = {};
  if (bearer) headers.Authorization = `Bearer ${bearer.replace(/^Bearer\s+/i, '')}`;
  if (apiKey) headers['X-Api-Key'] = apiKey;
  if (!bearer && !apiKey && process.env.AUTH_TOKEN_URL) {
    try {
      headers.Authorization = `Bearer ${(await new AuthTokenProvider(request).getToken('admin')).accessToken}`;
    } catch {
      test.skip(true, 'Blocked: the configured Corporate admin token fixture is unavailable.');
    }
  }

  const warning = 'Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops';
  const countWarnings = async (): Promise<number> => (await readFile(logPath!, 'utf8')).split(warning).length - 1;
  const beforeCount = logPath ? await countWarnings() : null;
  const url = `${(process.env.S30_19_BASE_URL ?? process.env.API_BASE_URL ?? 'http://127.0.0.1:5198').replace(/\/$/, '')}/bench/rerank`;
  const limit = Number(process.env.S30_19_LIMIT ?? '10');
  expect(Number.isInteger(limit) && limit >= 1 && limit <= 500,
    'S30_19_LIMIT must be an integer from 1 to 500').toBe(true);
  const data = {
    query: process.env.S30_19_QUERY ?? 'National Taichung Theater exclusive evening Taiwan',
    sources: [process.env.S30_19_SOURCE ?? 'navigator'],
    limit
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await request.post(url, { data, headers, timeout: 120_000 });
    log('S30-19 rerank response', { attempt, target: new URL(url).origin,
      endpoint: '/bench/rerank', status: response.status() });
    const statusHint = response.status() === 404
      ? 'Enable Retrieval:RerankerTelemetry=true and restart LocalApi'
      : response.status() === 401 || response.status() === 403
        ? 'Corporate mode requires a RetrievalAdmin bearer token or an API key with retrieval:admin'
        : 'The benchmark request needs an available LocalApi';
    expect(response.status(), statusHint).toBe(200);
    const body = await response.json() as { chunks?: number; dataItems?: number; elapsedMs?: number };
    expect(Number.isInteger(body.chunks) && body.chunks! > 0,
      'The indexed query must return chunks so neighbor expansion runs').toBe(true);
    expect(Number.isInteger(body.dataItems) && body.dataItems! >= 0).toBe(true);
    expect(typeof body.elapsedMs === 'number' && body.elapsedMs >= 0).toBe(true);
    log('S30-19 rerank metrics', { attempt, chunks: body.chunks,
      dataItems: body.dataItems, serverElapsedMs: body.elapsedMs });
  }

  if (beforeCount !== null) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const newWarnings = await countWarnings() - beforeCount;
    log('S30-19 hop-cap warning', { newWarnings });
    expect(newWarnings, 'A fresh LocalApi instance should emit the hop-cap warning once across two requests').toBe(1);
  } else {
    log('S30-19 hop-cap warning', { status: 'not checked; S30_19_LOG_PATH is unset' });
  }
});

test.describe.serial('SEP-17/18: feedback is bound to the answer revision (message 814)', () => {
  test('SEP-17: down vote is stored for the displayed revision', async ({ request }) => {
    log('SEP-17 start', { messageId });
    const { headers, ownerId } = await corporateContext(request);
    const db = new FeedbackDb();
    const messages = await db.message();
    log('SEP-17 message lookup', {
      count: messages.length,
      messageId,
      role: messages[0]?.role,
      status: messages[0]?.status,
      answerRevision: messages[0]?.answer_revision,
      ownerMatches: messages[0]?.owner_id === ownerId
    });
    expect(messages, 'Assistant message 814 must exist').toHaveLength(1);
    const message = messages[0];
    expect(message.role).toBe('assistant');
    expect(message.status).toBe('complete');
    expect(message.owner_id, 'The Corporate user must own message 814').toBe(ownerId);
    const sessionId = numericId(message.session_id);
    const latestAssistantId = await db.latestAssistantId(sessionId);
    log('SEP-17 regenerate preflight', { sessionId, latestAssistantId, expectedMessageId: messageId });
    expect(latestAssistantId, 'Regenerate targets the latest assistant message').toBe(messageId);
    const originalRevision = message.answer_revision;

    const result = await submitFeedback(request, headers, 'down', originalRevision, 'SEP-17');
    expect(result).toMatchObject({ accepted: true, superseded: false });
    const storedFeedback = await db.feedback(ownerId);
    log('SEP-17 stored feedback', feedbackSummary(storedFeedback, ownerId));
    expect(storedFeedback).toEqual([{
      owner_id: ownerId,
      message_id: messageId,
      verdict: 'down',
      answer_revision: originalRevision,
      dirty: true
    }]);
    log('SEP-17 passed', { messageId, answerRevision: originalRevision });
  });

  test('SEP-18: stale vote cannot replace the vote on a regenerated answer', async ({ request }) => {
    log('SEP-18 start', { messageId });
    const { headers, ownerId } = await corporateContext(request);
    const db = new FeedbackDb();
    const before = await db.message();
    log('SEP-18 pre-regenerate message', {
      count: before.length,
      role: before[0]?.role,
      status: before[0]?.status,
      answerRevision: before[0]?.answer_revision,
      ownerMatches: before[0]?.owner_id === ownerId
    });
    expect(before, 'Assistant message 814 must exist').toHaveLength(1);
    expect(before[0].role).toBe('assistant');
    expect(before[0].status).toBe('complete');
    expect(before[0].owner_id, 'The Corporate user must own message 814').toBe(ownerId);
    const sessionId = numericId(before[0].session_id);
    const originalRevision = before[0].answer_revision;
    const latestAssistantId = await db.latestAssistantId(sessionId);
    log('SEP-18 regenerate target', { latestAssistantId, expectedMessageId: messageId });
    expect(latestAssistantId, 'Message 814 must still be the latest assistant answer').toBe(messageId);
    log('SEP-18 POST /chat request', { sessionId, retryLatest: true });
    const regenerated = await jsonResponse<RegenerateResponse>(await request.post(`${apiBaseUrl}/chat`, {
      headers,
      data: { sessionId, retryLatest: true },
      timeout: 300_000
    }));
    log('SEP-18 POST /chat response', {
      sessionId: regenerated.sessionId,
      assistantMessageId: regenerated.assistantMessageId,
      answerRevision: regenerated.answerRevision
    });
    expect(regenerated.sessionId).toBe(sessionId);
    expect(regenerated.assistantMessageId).toBe(messageId);
    expect(regenerated.answerRevision).toBeGreaterThan(originalRevision);

    const current = await db.message();
    log('SEP-18 regenerated message in DB', { count: current.length, answerRevision: current[0]?.answer_revision, status: current[0]?.status });
    expect(current[0].answer_revision).toBe(regenerated.answerRevision);
    const up = await submitFeedback(request, headers, 'up', regenerated.answerRevision, 'SEP-18 current');
    expect(up).toMatchObject({ accepted: true, superseded: false });

    const stale = await submitFeedback(request, headers, 'down', originalRevision, 'SEP-18 stale');
    expect(stale).toMatchObject({ accepted: false, superseded: true, storedRevision: regenerated.answerRevision });
    const storedFeedback = await db.feedback(ownerId);
    log('SEP-18 stored feedback after stale vote', feedbackSummary(storedFeedback, ownerId));
    expect(storedFeedback).toEqual([{
      owner_id: ownerId,
      message_id: messageId,
      verdict: 'up',
      answer_revision: regenerated.answerRevision,
      dirty: true
    }]);
    log('SEP-18 passed', { messageId, originalRevision, currentRevision: regenerated.answerRevision });
  });
});

interface TuningCaseRow {
  id: string | number;
  session_id: string | number;
  message_id: string | number | null;
  signal_types: string[];
  status: string;
  answer_revision: number;
  disposition_reason: string | null;
  human_verdict: string | null;
  judge_verdict: string | null;
  absence_claim: boolean;
  probe_outcome: string | null;
  probe_detail: string | null;
}

interface FailureCaseApi {
  id: number;
  sessionId: number;
  messageId: number | null;
  ownerId: string | null;
  answerRevision: number;
  signals: string[];
  status: string;
  evidenceReferences: Array<{ messageId: number; revision: number; kind?: string | null }>;
  sessionWatermark: number;
  transcriptRoute: string | null;
  probeEventId: number | null;
  judgeVerdict: string | null;
  absenceClaim: boolean;
}

interface ClusterApi {
  id: number;
  status: string;
  unresolvedCount: number;
  updatedUtc: string;
}

class TuningDb extends DBTool {
  async casesWithCorrection(): Promise<TuningCaseRow[]> {
    return this.selectAction<TuningCaseRow>(`
      SELECT id, session_id, message_id, signal_types, status, answer_revision,
             disposition_reason, human_verdict, judge_verdict, absence_claim,
             probe_outcome, probe_detail
      FROM tuning.failure_case
      WHERE 'correction' = ANY(signal_types)
      ORDER BY (id = 204) DESC, id DESC LIMIT 30
    `);
  }

  async caseById(id: number): Promise<TuningCaseRow | null> {
    const rows = await this.selectAction<TuningCaseRow>(`
      SELECT id, session_id, message_id, signal_types, status, answer_revision,
             disposition_reason, human_verdict, judge_verdict, absence_claim,
             probe_outcome, probe_detail
      FROM tuning.failure_case WHERE id = ${id}
    `);
    return rows[0] ?? null;
  }

  async messageById(id: number): Promise<{
    id: string | number; session_id: string | number; owner_id: string | null;
    role: string; status: string | null; answer_revision: number;
    content: string; generation_started_utc: Date; has_answer_log: boolean;
  } | null> {
    const rows = await this.selectAction<{
      id: string | number; session_id: string | number; owner_id: string | null;
      role: string; status: string | null; answer_revision: number;
      content: string; generation_started_utc: Date; has_answer_log: boolean;
    }>(`
      SELECT id, session_id, owner_id, role, status, answer_revision, content,
             generation_started_utc, answer_log_json IS NOT NULL AS has_answer_log
      FROM chat.message WHERE id = ${id}
    `);
    return rows[0] ?? null;
  }

  async latestAssistantId(sessionId: number): Promise<number | null> {
    const rows = await this.selectAction<{ id: string | number }>(`
      SELECT id FROM chat.message WHERE session_id = ${sessionId} AND role = 'assistant'
      ORDER BY id DESC LIMIT 1
    `);
    return rows[0] ? numericId(rows[0].id) : null;
  }

  async sessionById(id: number): Promise<{ owner_id: string | null; is_deleted: boolean; origin: string | null } | null> {
    const rows = await this.selectAction<{ owner_id: string | null; is_deleted: boolean; origin: string | null }>(`
      SELECT owner_id, deleted AS is_deleted, origin FROM chat.session WHERE id = ${id}
    `);
    return rows[0] ?? null;
  }

  async eventCount(caseId: number, eventType: 'disposition' | 'absence-probe'): Promise<number> {
    const rows = await this.selectAction<{ count: string | number }>(`
      SELECT count(*) AS count FROM tuning.ledger
      WHERE entry_table = 'failure_case' AND entry_id = ${caseId} AND event_type = '${eventType}'
    `);
    return Number(rows[0].count);
  }
}

function requiredFixtureId(name: string): number {
  const raw = process.env[name];
  expect(raw, `Fixture prerequisite: set ${name} to an isolated test case ID`).toBeTruthy();
  const id = numericId(raw!);
  expect(id, `${name} must be positive`).toBeGreaterThan(0);
  return id;
}

function requireIsolatedCase(caseId: number, sessionId: number): void {
  expect([204, 205], 'Use an isolated fixture; do not mutate the provided cases 204/205').not.toContain(caseId);
  expect(sessionId, 'Use an isolated fixture; do not mutate the provided session 284').not.toBe(284);
}

async function getFailures(
  request: APIRequestContext,
  headers: Record<string, string>,
  signal?: string
): Promise<FailureCaseApi[]> {
  const suffix = signal ? `?signal=${encodeURIComponent(signal)}` : '';
  return jsonResponse<FailureCaseApi[]>(await request.get(`${apiBaseUrl}/admin/tuning/failures${suffix}`, { headers }));
}

test('SEP-19: correction case is exposed with review tokens', async ({ request }) => {
  log('SEP-19 start', { signal: 'correction' });
  const { headers } = await corporateContext(request);
  const db = new TuningDb();
  const dbCases = await db.casesWithCorrection();
  const apiCases = await getFailures(request, headers, 'correction');
  log('SEP-19 case inventory', { dbCount: dbCases.length, apiCount: apiCases.length });
  expect(dbCases.length, 'No correction case in tuning.failure_case; detector fixture is missing').toBeGreaterThan(0);
  const pair = dbCases.map((row) => ({ row, api: apiCases.find((item) => item.id === numericId(row.id)) }))
    .find((item) => item.api);
  expect(pair, 'No current correction case from SQL appears in GET /failures (500-row API limit or hidden session)').toBeDefined();
  const { row, api } = pair!;
  const caseId = numericId(row.id);
  const sessionId = numericId(row.session_id);
  const caseMessageId = row.message_id === null ? null : numericId(row.message_id);
  const message = caseMessageId === null ? null : await db.messageById(caseMessageId);
  log('SEP-19 selected case', { caseId, sessionId, caseMessageId, signals: row.signal_types,
    status: row.status, answerRevision: row.answer_revision, messageRevision: message?.answer_revision });
  expect(message, 'Correction case must reference an assistant message').not.toBeNull();
  expect(message?.role).toBe('assistant');
  expect(numericId(message!.session_id)).toBe(sessionId);
  expect(message!.answer_revision).toBe(row.answer_revision);
  expect(api).toMatchObject({ id: caseId, sessionId, messageId: caseMessageId,
    answerRevision: row.answer_revision, status: row.status });
  expect(api!.signals).toEqual(expect.arrayContaining(row.signal_types));
  expect(api!.signals).toContain('correction');
  expect(Array.isArray(api!.evidenceReferences)).toBe(true);
  expect(api!.sessionWatermark).toBeGreaterThan(0);
  expect(api!.transcriptRoute).toMatch(new RegExp(`/sessions/${sessionId}/messages$`));
  log('SEP-19 review tokens', { evidenceReferenceCount: api!.evidenceReferences.length,
    sessionWatermark: api!.sessionWatermark, hasTranscriptRoute: Boolean(api!.transcriptRoute),
    judgeVerdict: api!.judgeVerdict });

  const transcript = await request.get(`${apiBaseUrl}${api!.transcriptRoute}`, { headers });
  if (transcript.status() === 403) {
    log('SEP-19 transcript', { status: 403, reason: 'SystemAudit permission unavailable' });
  } else {
    const body = await jsonResponse<{ sessionId: number; messages: Array<{ id: number }> }>(transcript);
    expect(body.sessionId).toBe(sessionId);
    expect(body.messages.some((item) => item.id === caseMessageId)).toBe(true);
    log('SEP-19 transcript', { status: 200, messageCount: body.messages.length, caseMessageFound: true });
  }
});

test('SEP-20: stale disposition is rejected without a write', async ({ request }) => {
  test.setTimeout(420_000);
  const caseId = requiredFixtureId('TUNING_SEP20_CASE_ID');
  const { headers, ownerId } = await corporateContext(request);
  const db = new TuningDb();
  const row = await db.caseById(caseId);
  expect(row, `Fixture prerequisite: failure case ${caseId} must exist`).not.toBeNull();
  const sessionId = numericId(row!.session_id);
  requireIsolatedCase(caseId, sessionId);
  const session = await db.sessionById(sessionId);
  expect(session).toMatchObject({ owner_id: ownerId, is_deleted: false, origin: null });
  expect(row!.status, 'Fixture case must be unresolved').toMatch(/^(new|clustered)$/);
  expect(row!.message_id, 'Fixture case must reference an assistant answer').not.toBeNull();
  const caseMessage = await db.messageById(numericId(row!.message_id!));
  expect(caseMessage).toMatchObject({ role: 'assistant', owner_id: ownerId });
  expect(numericId(caseMessage!.session_id)).toBe(sessionId);
  const latestAssistantId = await db.latestAssistantId(sessionId);
  expect(latestAssistantId, 'Fixture session must have an assistant answer').not.toBeNull();
  const latest = await db.messageById(latestAssistantId!);
  expect(latest).toMatchObject({ role: 'assistant', status: 'complete', owner_id: ownerId, has_answer_log: true });
  const reviewed = (await getFailures(request, headers)).find((item) => item.id === caseId);
  expect(reviewed, `Fixture case ${caseId} must be visible in GET /failures`).toBeDefined();
  expect(reviewed!.sessionId).toBe(sessionId);
  expect(Array.isArray(reviewed!.evidenceReferences)).toBe(true);
  const originalEventCount = await db.eventCount(caseId, 'disposition');
  log('SEP-20 retained review snapshot', { caseId, sessionId, reviewedRevision: reviewed!.answerRevision,
    evidenceReferenceCount: reviewed!.evidenceReferences.length, probeEventId: reviewed!.probeEventId,
    latestAssistantId, latestRevision: latest!.answer_revision });

  const regenerated = await jsonResponse<RegenerateResponse>(await request.post(`${apiBaseUrl}/chat`, {
    headers, data: { sessionId, retryLatest: true }, timeout: 300_000
  }));
  expect(regenerated.assistantMessageId).toBe(latestAssistantId);
  expect(regenerated.answerRevision).toBeGreaterThan(latest!.answer_revision);
  const refreshed = (await getFailures(request, headers)).find((item) => item.id === caseId);
  expect(refreshed, 'Fixture case disappeared after Regenerate').toBeDefined();
  expect(refreshed!.evidenceReferences, 'Regenerate must change the evidence snapshot').not.toEqual(reviewed!.evidenceReferences);
  log('SEP-20 refreshed snapshot', { caseId, answerRevision: refreshed!.answerRevision,
    evidenceReferenceCount: refreshed!.evidenceReferences.length, regeneratedRevision: regenerated.answerRevision });

  const response = await request.post(`${apiBaseUrl}/admin/tuning/failures/${caseId}/disposition`, {
    headers,
    data: { disposition: 'dismissed', reason: 'not-a-failure',
      reviewedRevision: reviewed!.answerRevision,
      evidenceReferences: reviewed!.evidenceReferences,
      probeEventId: reviewed!.probeEventId }
  });
  log('SEP-20 stale disposition response', { status: response.status() });
  expect(response.status()).toBe(409);
  const after = await db.caseById(caseId);
  expect(after?.status).toBe(row!.status);
  expect(after?.disposition_reason).toBe(row!.disposition_reason);
  expect(after?.human_verdict).toBe(row!.human_verdict);
  expect(await db.eventCount(caseId, 'disposition')).toBe(originalEventCount);
  log('SEP-20 passed', { caseId, statusUnchanged: true, dispositionEventCount: originalEventCount });
});

test('SEP-21: manual judge and dry-run absence probe use a confirmed source fixture', async ({ request }) => {
  test.setTimeout(420_000);
  const caseId = requiredFixtureId('TUNING_SEP21_CASE_ID');
  const sourceQuery = process.env.TUNING_SEP21_SOURCE_QUERY?.trim();
  const externalId = process.env.TUNING_SEP21_SOURCE_EXTERNAL_ID?.trim();
  const absencePhrase = process.env.TUNING_SEP21_ABSENCE_PHRASE?.trim();
  expect(sourceQuery, 'Fixture prerequisite: set TUNING_SEP21_SOURCE_QUERY').toBeTruthy();
  expect(externalId, 'Fixture prerequisite: set TUNING_SEP21_SOURCE_EXTERNAL_ID').toBeTruthy();
  expect(absencePhrase, 'Fixture prerequisite: set TUNING_SEP21_ABSENCE_PHRASE').toBeTruthy();
  const { headers } = await corporateContext(request);
  const db = new TuningDb();
  const row = await db.caseById(caseId);
  expect(row, `Fixture prerequisite: failure case ${caseId} must exist`).not.toBeNull();
  const sessionId = numericId(row!.session_id);
  requireIsolatedCase(caseId, sessionId);
  expect(row!.message_id).not.toBeNull();
  const message = await db.messageById(numericId(row!.message_id!));
  expect(message).toMatchObject({ role: 'assistant', status: 'complete' });
  expect(message!.content.includes(absencePhrase!), 'Fixture answer must contain the known false absence claim').toBe(true);
  const sourceMatches = await jsonResponse<Array<{
    identity: { dataItemType: string; source: string; sourceAccount: string | null;
      externalId: string; partId: string | null };
    identityComplete: boolean; createdAtUtc: string;
  }>>(await request.get(`${apiBaseUrl}/admin/tuning/records/resolve`, {
    headers, params: { q: sourceQuery!, limit: 50 }
  }));
  const matchingSources = sourceMatches.filter((item) => item.identity.externalId === externalId);
  expect(matchingSources, 'Known source record must be uniquely resolvable before judge/probe').toHaveLength(1);
  const source = matchingSources[0];
  expect(source!.identityComplete).toBe(true);
  expect(Date.parse(source!.createdAtUtc), 'Source date must be valid').not.toBeNaN();
  expect(Date.parse(source!.createdAtUtc), 'Source must predate the answer under review')
    .toBeLessThanOrEqual(message!.generation_started_utc.getTime());
  log('SEP-21 fixture verified', { caseId, sessionId, sourceRecordFound: true,
    absencePhraseMatches: true, sourceCreatedAtUtc: source!.createdAtUtc });

  const judged = await jsonResponse<{
    sessionId: number; outcome: string;
    cases: Array<{ id: number; absenceClaim: boolean; judgeVerdict: string | null }>;
  }>(await request.post(`${apiBaseUrl}/admin/tuning/detection/sessions/${sessionId}/judge`, {
    headers, timeout: 300_000
  }));
  expect(judged.sessionId).toBe(sessionId);
  expect(typeof judged.outcome).toBe('string');
  const judgedCase = judged.cases.find((item) => item.id === caseId);
  expect(judgedCase, 'Judge response must include the fixture case').toBeDefined();
  expect(judgedCase!.absenceClaim, 'Judge must classify this fixture as an absence claim').toBe(true);
  const listed = (await getFailures(request, headers)).find((item) => item.id === caseId);
  expect(listed?.absenceClaim).toBe(true);
  log('SEP-21 judge outcome', { caseId, outcome: judged.outcome,
    caseCount: judged.cases.length, absenceClaim: judgedCase!.absenceClaim,
    judgeVerdict: judgedCase!.judgeVerdict });

  const beforeProbe = await db.caseById(caseId);
  const beforeProbeEvents = await db.eventCount(caseId, 'absence-probe');
  const probe = await jsonResponse<{
    caseId: number; dryRun: boolean; status: string; outcome: string | null;
    detail: { subjects: Array<{ outcome: string; confirmingHits: Array<{
      dataItemType: string; source: string; sourceAccount: string | null;
      externalId: string; partId: string | null;
    }> | null }> } | null;
  }>(await request.post(`${apiBaseUrl}/admin/tuning/detection/cases/${caseId}/probe?dryRun=true`, {
    headers, timeout: 300_000
  }));
  log('SEP-21 dry-run probe outcome', { caseId, status: probe.status, outcome: probe.outcome,
    subjectCount: probe.detail?.subjects.length ?? 0 });
  expect(probe).toMatchObject({ caseId, dryRun: true, status: 'probed' });
  expect(probe.detail?.subjects.length).toBeGreaterThan(0);
  const afterProbe = await db.caseById(caseId);
  expect(afterProbe, 'dryRun must leave the failure case unchanged').toEqual(beforeProbe);
  expect(await db.eventCount(caseId, 'absence-probe'), 'dryRun must not append an absence-probe event').toBe(beforeProbeEvents);
  const confirmingHits = probe.detail!.subjects.flatMap((subject) => subject.confirmingHits ?? []);
  expect(probe.outcome, 'A known source exists; inconclusive/not-found does not prove absence').toBe('confirmed');
  expect(confirmingHits.some((hit) =>
    hit.dataItemType === source.identity.dataItemType &&
    hit.source === source.identity.source &&
    hit.sourceAccount === source.identity.sourceAccount &&
    hit.externalId === source.identity.externalId &&
    (hit.partId ?? '') === (source.identity.partId ?? '')
  ), 'Probe confirmation must cite the known five-part source identity').toBe(true);
  log('SEP-21 passed', { caseId, outcome: probe.outcome, knownSourceConfirmed: true, dryRunUnchanged: true });
});

test('SEP-22: default cluster queue hides zero-unresolved groups', async ({ request }) => {
  const { headers } = await corporateContext(request);
  const base = `${apiBaseUrl}/admin/tuning/clusters`;
  const visible = await jsonResponse<ClusterApi[]>(await request.get(base, { headers }));
  const all = await jsonResponse<ClusterApi[]>(await request.get(`${base}?includeResolved=true`, { headers }));
  log('SEP-22 cluster lists', { defaultCount: visible.length, includeResolvedCount: all.length,
    zeroUnresolvedCount: all.filter((item) => item.unresolvedCount === 0).length });
  expect(all.length, 'Fixture prerequisite: clustering has no clusters; run clustering before SEP-22').toBeGreaterThan(0);
  for (const cluster of visible) {
    expect(['open', 'stale']).toContain(cluster.status);
    expect(cluster.unresolvedCount).toBeGreaterThan(0);
  }
  for (let index = 1; index < visible.length; index++) {
    const previous = visible[index - 1];
    const current = visible[index];
    expect(previous.unresolvedCount).toBeGreaterThanOrEqual(current.unresolvedCount);
    if (previous.unresolvedCount === current.unresolvedCount) {
      expect(Date.parse(previous.updatedUtc)).toBeGreaterThanOrEqual(Date.parse(current.updatedUtc));
    }
  }
  const visibleIds = new Set(visible.map((item) => item.id));
  const allIds = new Set(all.map((item) => item.id));
  for (const id of visibleIds) expect(allIds.has(id), `Cluster ${id} missing from includeResolved`).toBe(true);
  for (const cluster of all.filter((item) => item.unresolvedCount === 0)) {
    expect(visibleIds.has(cluster.id), `Resolved cluster ${cluster.id} must be hidden by default`).toBe(false);
  }
  log('SEP-22 passed', { defaultCount: visible.length, includeResolvedCount: all.length });
});
