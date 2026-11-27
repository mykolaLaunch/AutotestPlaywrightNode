import fs from 'fs';
import path from 'path';
import { APIRequestContext, APIResponse, expect, test, TestInfo } from '@playwright/test';
import { AuthTokenProvider } from '../../../../src/testing/auth/AuthTokenProvider';
import { AuthRepository } from '../../../../src/api/repositories/AuthRepository';
import { AuthRole } from '../../../../src/api/models/auth';
import { loadEnvOnce } from '../../../../src/testing/utils/envLoader';

export const TARGET_HEAD = '72aa97f2c95aa3d7aeb60afc1ede85a872d21818';
export type Row = Record<string, any>;
export interface Identity {
  role: AuthRole;
  userEntityId: string;
  grantsConfirmed: boolean;
  allowedInstanceIds: string[] | null;
  allowedScopeIds: string[] | null;
  tokenEnv?: string;
  authorEntityIds?: string[];
}
export interface Arm {
  baseURL?: string;
  configurationConfirmed: boolean;
  recordCountsEnabled: boolean;
  structuredCollections: string[];
  valueAliases?: Record<string, Record<string, string>>;
  unifiedAgentEnabled?: boolean;
  unifiedFollowUpEnabled?: boolean;
  searchProvider?: string;
  toolApi?: string;
  serverBuild: { commit: string; evidence: string };
}
export interface Profile {
  fixtureSnapshotConfirmed: boolean;
  arms: Record<string, Arm>;
  users: Record<string, Identity>;
  diagnosticDirectory?: string;
  desktopCaptureFile?: string;
}

/** Preserve integer tokens before JSON.parse can round an int64 ID. */
export function parseJson<T = Row>(body: string): T {
  const preserved = body.replace(/"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, token => {
    if (/^-?\d+$/.test(token) && (BigInt(token) > BigInt(Number.MAX_SAFE_INTEGER)
      || BigInt(token) < BigInt(Number.MIN_SAFE_INTEGER))) return `"${token}"`;
    return token;
  });
  try { return JSON.parse(preserved) as T; }
  catch { throw new Error('Invalid JSON; response body omitted'); }
}
export function integerId(value: unknown): string {
  expect(typeof value === 'string' || (typeof value === 'number' && Number.isSafeInteger(value)),
    'Session/message ID must retain int64 precision').toBe(true);
  expect(/^[1-9]\d*$/.test(String(value)), 'Expected positive integer ID').toBe(true);
  return BigInt(String(value)).toString();
}
export function blocked(reason: string): never {
  test.skip(true, `Blocked: ${reason}`);
  throw new Error('Unreachable after test.skip');
}
export function need(condition: unknown, reason: string): asserts condition {
  if (!condition) blocked(reason);
}
export function observedStatus(info: TestInfo): string {
  return info.annotations.some(a => a.type === 'skip') ? 'blocked' : info.status ?? 'unknown';
}
export function readProfile(): Profile {
  loadEnvOnce();
  const file = process.env.OCT02_PROFILE_FILE;
  need(file && fs.existsSync(file), 'set OCT02_PROFILE_FILE to the confirmed setup JSON; see october-02-setup.md');
  return parseJson<Profile>(fs.readFileSync(file, 'utf8'));
}
export function selectArm(profile: Profile, name: string, baseURL?: string): Arm & { baseURL: string } {
  const arm = profile.arms?.[name];
  need(arm?.configurationConfirmed, `profile arm ${name} has not been confirmed after a server restart`);
  need(arm.serverBuild?.commit === TARGET_HEAD && arm.serverBuild.evidence?.trim(),
    `${name}: record actual deployed server build evidence for ${TARGET_HEAD}; local Git SHA is insufficient`);
  const target = arm.baseURL ?? baseURL;
  need(target, `${name}: configure baseURL or API_BASE_URL`);
  const url = new URL(target);
  expect(!url.username && !url.password && !url.search && !url.hash, 'baseURL must contain no credentials/query/fragment').toBe(true);
  expect(['http:', 'https:']).toContain(url.protocol);
  return { ...arm, baseURL: target.replace(/\/$/, '') };
}

export interface SseEvent { type: string; data: string }
/** Existing feedback-spec event/data semantics, extended with partial-line buffering. */
export class SseParser {
  private pending = '';
  private type = 'message';
  private data: string[] = [];
  readonly events: SseEvent[] = [];
  feed(chunk: string): void {
    this.pending += chunk;
    let end: number;
    while ((end = this.pending.indexOf('\n')) >= 0) {
      const line = this.pending.slice(0, end).replace(/\r$/, '');
      this.pending = this.pending.slice(end + 1);
      if (!line) {
        if (this.data.length) this.events.push({ type: this.type, data: this.data.join('\n') });
        this.type = 'message'; this.data = [];
      } else if (line.startsWith('event:')) this.type = line.slice(6).trim();
      else if (line.startsWith('data:')) this.data.push(line.slice(5).replace(/^ /, ''));
    }
  }
  finish(): SseEvent[] { return this.events; }
}
export interface ToolCall { toolName: string; args: Row; resultText?: string }
export interface Diagnostic {
  sessionId: string;
  assistantMessageId: string;
  source: string;
  provider?: string;
  toolApi?: string;
  toolCalls: ToolCall[];
  catalog?: string;
}
export interface Turn {
  sessionId: string;
  messageId: string;
  answer: string;
  citations: Row[];
  log: Row;
  diagnostic?: Diagnostic;
}
export function redact(text: string): string {
  return text.replace(/Bearer\s+[^\s"<>]+/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, '[TOKEN]')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[EMAIL]')
    .replace(/((?:password|access_token|refresh_token|api[_-]?key|client_secret)\s*[=:]\s*)[^\s,;"}]+/gi, '$1[REDACTED]');
}
export class OctoberApi {
  protected headers: Record<string, string> = {};
  private sessions: string[] = [];
  readonly evidence: Row;
  constructor(protected request: APIRequestContext, readonly caseId: string,
    readonly arm: Arm & { baseURL: string }, readonly identity: Identity,
    private profile: Profile, private info: TestInfo, alias: string,
    private options: { titlePrefix?: string; logTag?: string; missingRolesAreBlocked?: boolean } = {}) {
    this.evidence = { caseId, userAlias: alias, configuration: {
      recordCountsEnabled: arm.recordCountsEnabled, structuredCollections: arm.structuredCollections,
      unifiedAgentEnabled: arm.unifiedAgentEnabled, unifiedFollowUpEnabled: arm.unifiedFollowUpEnabled,
      searchProvider: arm.searchProvider, toolApi: arm.toolApi },
    serverBuild: arm.serverBuild, turns: [], oracle: {}, http: [], cleanup: [] };
  }
  async authenticate(): Promise<void> {
    need(this.identity?.grantsConfirmed && this.identity.userEntityId,
      'identity and effective instance/scope grants must be confirmed');
    for (const key of ['allowedInstanceIds', 'allowedScopeIds'] as const) {
      const value = this.identity[key];
      need(value !== undefined, `${key} is unknown; obtain effective Corporate grants before counting`);
      expect(value === null || (Array.isArray(value) && value.every(v => typeof v === 'string')),
        `${key} must explicitly be null (confirmed unrestricted) or an array of exact strings`).toBe(true);
    }
    const role = this.identity.role;
    expect(['admin', 'manager', 'user']).toContain(role);
    let token: string;
    if (this.identity.tokenEnv) {
      const value = process.env[this.identity.tokenEnv];
      need(value, `missing token environment variable ${this.identity.tokenEnv}`);
      token = value;
    } else {
      need(process.env.AUTH_TOKEN_URL && process.env.AUTH_CLIENT_ID && process.env[`AUTH_${role.toUpperCase()}_USERNAME`]
        && (process.env[`AUTH_${role.toUpperCase()}_PASSWORD`] || process.env.AUTH_DEFAULT_PASSWORD),
      `existing AuthTokenProvider credentials for ${role} are incomplete`);
      try { token = (await new AuthTokenProvider(this.request).getToken(role)).accessToken; }
      catch { throw new Error(`Corporate ${role} token resolution failed; inspect AUTH_* setup (credentials omitted)`); }
    }
    token = token.trim().replace(/^Bearer\s+/i, '');
    this.headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    const auth = new AuthRepository(this.request, this.arm.baseURL).withBearerToken(token);
    const mode = await this.parsed<Row>(await this.safe(() => auth.getModeRaw()), '/auth/mode');
    expect(mode.mode, 'This suite requires Corporate mode').toBe('Corporate');
    const me = await this.parsed<Row>(await this.safe(() => auth.getMeRaw()), '/auth/me');
    expect(me.id === this.identity.userEntityId, 'Token identity must match the confirmed grants').toBe(true);
    const permitted = Array.isArray(me.roles) && me.roles.some((r: string) => ['admin', 'manager', 'user'].includes(r.toLowerCase()));
    if (this.options.missingRolesAreBlocked) need(permitted, 'Corporate role must grant ChatWrite and ChatRead');
    else expect(permitted, 'Corporate role must grant ChatWrite and ChatRead').toBe(true);
    console.info(`[${this.options.logTag ?? 'oct02'}] ${this.caseId}: Corporate preflight OK`);
  }
  protected async safe(action: () => Promise<APIResponse>): Promise<APIResponse> {
    try { return await action(); }
    catch { throw new Error(`${this.caseId}: HTTP transport failure; request headers/body omitted`); }
  }
  protected async parsed<T>(response: APIResponse, endpoint: string, status = 200): Promise<T> {
    this.evidence.http.push({ endpoint, status: response.status() });
    expect(response.status(), `${endpoint}: HTTP status (response body omitted)`).toBe(status);
    return parseJson<T>(await response.text());
  }
  async newSession(): Promise<string> {
    const response = await this.safe(() => this.request.post(`${this.arm.baseURL}/chat/sessions`, {
      headers: this.headers, data: { title: `${this.options.titlePrefix ?? 'QA-OCT02'} ${this.caseId}` }
    }));
    expect(response.status(), 'POST /chat/sessions').toBe(201);
    const sessionId = integerId(parseJson<Row>(await response.text()).id);
    this.sessions.push(sessionId);
    return sessionId;
  }
  async ask(prompt: string, sessionId = ''): Promise<Turn> {
    if (!sessionId) sessionId = await this.newSession();
    expect(this.sessions).toContain(sessionId);
    // Keep JSON sessionId numeric even beyond Number.MAX_SAFE_INTEGER.
    const data = `{"query":${JSON.stringify(prompt)},"sessionId":${sessionId},"retryLatest":false,"includeAnswerLog":true,"isAutomation":false}`;
    const response = await this.safe(() => this.request.post(`${this.arm.baseURL}/chat/stream`, {
      headers: { ...this.headers, Accept: 'text/event-stream', 'Content-Type': 'application/json' }, data, timeout: 240_000
    }));
    this.evidence.http.push({ endpoint: '/chat/stream', status: response.status() });
    expect(response.status(), 'POST /chat/stream').toBe(200);
    expect(response.headers()['content-type'] ?? '').toContain('text/event-stream');
    const parser = new SseParser();
    parser.feed(await response.text()); // Playwright buffers transport; parser supports partial feeds too.
    const events = parser.finish();
    const observed: Row = { sessionId, prompt, eventTypes: [...new Set(events.map(e => e.type))] };
    this.evidence.turns.push(observed);
    const errors = events.filter(e => e.type === 'error');
    if (errors.length) {
      observed.error = redact(errors.map(e => e.data).join('\n')).slice(0, 1000);
      throw new Error('SSE error event: turn failed; see sanitized evidence (provider/infrastructure may be the cause)');
    }
    expect(events.some(e => e.data === '[DONE]'), 'SSE must include a complete [DONE] frame').toBe(true);
    const sessionEvent = events.find(e => e.type === 'session');
    expect(Boolean(sessionEvent), 'SSE session event is required').toBe(true);
    const session = parseJson<Row>(sessionEvent!.data);
    expect(integerId(session.sessionId)).toBe(sessionId);
    const messageId = integerId(session.assistantMessageId);
    integerId(session.userMessageId);
    expect(Number.isInteger(session.answerRevision)).toBe(true);
    expect(Number.isFinite(Date.parse(session.createdAtUtc))).toBe(true);
    observed.messageId = messageId;
    let streamed = '';
    for (const event of events.filter(e => e.type === 'message' && e.data !== '[DONE]')) {
      const value = parseJson<Row>(event.data);
      if (typeof value.token === 'string') streamed += value.token;
    }
    let message: Row | undefined;
    let log: Row | undefined;
    await expect.poll(async () => {
      const history = await this.parsed<Row[]>(await this.safe(() => this.request.get(
        `${this.arm.baseURL}/chat/sessions/${sessionId}/messages`, { headers: this.headers })), '/chat/sessions/{id}/messages');
      expect(Array.isArray(history)).toBe(true);
      message = history.find(row => integerId(row.id) === messageId);
      if (String(message?.status).toLowerCase() === 'error') throw new Error('Persisted assistant status is Error');
      if (String(message?.status).toLowerCase() !== 'complete') return false;
      const result = await this.safe(() => this.request.get(
        `${this.arm.baseURL}/chat/messages/${messageId}/answer-log`, { headers: this.headers }));
      if (result.status() === 404 || result.status() === 204) return false;
      log = await this.parsed<Row>(result, '/chat/messages/{id}/answer-log');
      return Boolean(log && typeof log === 'object' && Object.keys(log).length);
    }, { timeout: 60_000, intervals: [200, 500, 1000, 2000], message: 'Wait for persisted Complete and answer-log before next turn' }).toBe(true);
    expect(typeof message!.content === 'string' && message!.content.trim().length > 0, 'Persisted answer is empty').toBe(true);
    if (streamed) expect(message!.content.trim(), 'SSE tokens and persisted answer must agree').toBe(streamed.trim());
    const turn: Turn = { sessionId, messageId, answer: message!.content, citations: message!.citations ?? [], log: log! };
    const diagnosticPath = this.profile.diagnosticDirectory
      ? path.join(this.profile.diagnosticDirectory, `${messageId}.json`) : '';
    if (diagnosticPath && fs.existsSync(diagnosticPath)) {
      const diagnostic = parseJson<Diagnostic>(fs.readFileSync(diagnosticPath, 'utf8'));
      expect(integerId(diagnostic.sessionId)).toBe(sessionId);
      expect(integerId(diagnostic.assistantMessageId)).toBe(messageId);
      expect(Boolean(diagnostic.source?.trim()), 'Diagnostic must identify its real capture source').toBe(true);
      expect(Array.isArray(diagnostic.toolCalls)).toBe(true);
      turn.diagnostic = diagnostic;
    }
    observed.answer = redact(turn.answer);
    observed.citationCount = turn.citations.length;
    observed.routing = { responseSource: log!.responseSource, routing: log!.routing, redirect: log!.redirect };
    observed.tools = (log!.agent?.steps ?? []).map((s: Row) => ({ toolName: s.toolName, args: redact(s.toolArgsSummary ?? '') }));
    observed.diagnosticSource = turn.diagnostic?.source;
    if (turn.diagnostic) observed.diagnostic = { source: turn.diagnostic.source,
      provider: turn.diagnostic.provider, toolApi: turn.diagnostic.toolApi,
      toolCalls: turn.diagnostic.toolCalls.map(call => ({ toolName: call.toolName,
        collection: call.args.collection, groupBy: call.args.groupBy, countOnly: call.args.countOnly,
        fromDate: call.args.fromDate, toDate: call.args.toDate })) };
    console.info(`[oct02] ${this.caseId}: turn persisted, message=${messageId}, citations=${turn.citations.length}`);
    return turn;
  }
  async finish(attach = true): Promise<void> {
    for (const sessionId of this.sessions) {
      let status: number | string;
      try {
        status = (await this.request.delete(`${this.arm.baseURL}/chat/sessions/${sessionId}`,
          { headers: this.headers, timeout: 15_000 })).status();
      } catch { status = 'transport-error'; }
      this.evidence.cleanup.push({ sessionId, status });
    }
    const earlierFailure = this.evidence.status === 'failed';
    const cleanupOK = this.evidence.cleanup.every((row: Row) => row.status === 204);
    this.evidence.status = cleanupOK ? this.evidence.status ?? observedStatus(this.info) : 'failed';
    if (attach) await this.info.attach(`${this.caseId}-evidence`, {
      body: Buffer.from(JSON.stringify(this.evidence, null, 2)), contentType: 'application/json' });
    if (!cleanupOK && earlierFailure) this.info.annotations.push({ type: 'cleanup-failure',
      description: 'Cleanup of test-owned sessions failed as well; original failure retained, see evidence' });
    else expect(cleanupOK, 'Cleanup of test-owned sessions failed').toBe(true);
  }
}
