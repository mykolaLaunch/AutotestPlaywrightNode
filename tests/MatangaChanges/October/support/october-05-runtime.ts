import fs from 'fs';
import path from 'path';
import { StringDecoder } from 'string_decoder';
import { request as httpRequest, IncomingHttpHeaders } from 'http';
import { request as httpsRequest } from 'https';
import { APIRequestContext, expect, TestInfo } from '@playwright/test';
import inventory from '../../../../qa/test-cases/october-05-merged-changes.json';
import { loadEnvOnce } from '../../../../src/testing/utils/envLoader';
import { DBTool } from '../../../../src/db/DBTool';
import { OctoberApi, Arm, Identity, Profile, Row, Turn, SseParser, SseEvent,
  Diagnostic, need, parseJson, integerId, redact } from './october-02-api';
import { OctoberOracle, grants } from './october-02-oracle';

export const HEAD = 'e12b6f2d9faa9ba7cff78d018b5990f64b274be0';
export type Case = typeof inventory.cases[number];
export interface O05Arm extends Arm {
  isolated?: boolean;
  responseLanguage?: string;
  swaggerEnabled?: boolean;
  environmentName?: string;
  logFile?: string;
  hops?: number;
  rerankerTelemetry?: boolean;
  categorizer?: { provider: string; model: string; thinkingLevel: string; override: boolean };
  smallPoolConfirmed?: boolean;
  poolerMode?: 'direct' | 'session';
}
export interface Fixture extends Row {
  confirmed: boolean;
  evidence: string;
  userAlias?: string;
  adapterModule?: string;
  instanceId?: string;
  workItemId?: string;
  sessionId?: string;
  controlPhrases?: string[];
}
export interface O05Profile extends Profile {
  environmentName: string;
  testEnvironmentConfirmed: boolean;
  arms: Record<string, O05Arm>;
  cases: Record<string, Fixture>;
  models?: Record<string, { arm: string; model: string; provider: string }>;
  companionReports?: Record<string, string>;
}
export function profile(): O05Profile {
  loadEnvOnce();
  const file = process.env.OCT05_PROFILE_FILE;
  need(file && fs.existsSync(file), 'set OCT05_PROFILE_FILE; see documentation/october/05/october-05-setup.md');
  const value = parseJson<O05Profile>(fs.readFileSync(file, 'utf8'));
  need(value.testEnvironmentConfirmed && value.environmentName?.trim(), 'confirm the selected test deployment/environment');
  return value;
}
export function arm(profile: O05Profile, name: string, baseURL?: string): O05Arm & { baseURL: string } {
  const value = profile.arms[name];
  need(value?.configurationConfirmed, `configure and confirm arm ${name}`);
  need(value.serverBuild?.commit === HEAD && value.serverBuild.evidence?.trim(), `${name}: actual running server build evidence must match ${HEAD}`);
  const target = value.baseURL ?? baseURL;
  need(target, `set baseURL for arm ${name}`);
  const url = new URL(target);
  expect(['http:', 'https:']).toContain(url.protocol);
  expect(!url.username && !url.password && !url.search && !url.hash, 'baseURL must contain no credentials/query/hash').toBe(true);
  return { ...value, baseURL: target.replace(/\/$/, '') };
}
export function fixture(profile: O05Profile, id: string): Fixture {
  const value = profile.cases[id];
  need(value?.confirmed && value.evidence?.trim(), `${id}: prepare the source prerequisites and record fixture evidence`);
  return value;
}
export function scoped(identity: Identity): Row { return { ...grants(identity), authorEmail: 'qa-oct05-author@example.test' }; }
export function postgres(): O05Postgres {
  need(['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].every(k => process.env[k]), 'configure existing DBTool DB_* for this test deployment');
  return new O05Postgres();
}
export function graph(): OctoberOracle {
  need(process.env.NEO4J_LOGIN && process.env.NEO4J_PASSWORD && process.env.NEO4J_DATABASE,
    'configure existing Neo4jTool NEO4J_LOGIN/PASSWORD/DATABASE/URI for this deployment');
  return new OctoberOracle();
}
export class O05Postgres extends DBTool {
  constructor() { super({ options: '-c default_transaction_read_only=on -c statement_timeout=15000',
    connectionTimeoutMillis: 10_000, query_timeout: 20_000 }); }
  async read(sql: string): Promise<Row[]> {
    try { return await this.selectAction<Row>(sql); }
    catch { throw new Error('Read-only PostgreSQL query failed; connection details/rows omitted'); }
  }
  async caseQuery(source: Case, label: string, identity: Identity, f: Fixture, sessionId?: string): Promise<Row[]> {
    const block = source.blocks.find(b => b.language === 'sql' && b.label.replace(/:$/, '') === label);
    expect(Boolean(block), `No source SQL block ${label}`).toBe(true);
    let sql = block!.text;
    if (sql.includes('<TEST_OWNER_ID>')) sql = sql.replaceAll('<TEST_OWNER_ID>', identity.userEntityId.replace(/'/g, "''"));
    if (/\b12345\b/.test(sql)) { need(f.instanceId, 'supply isolated connector instanceId'); sql = sql.replace(/\b12345\b/g, integerId(f.instanceId)); }
    if (sql.includes('<SESSION_ID>') || sql.includes('123456789')) {
      need(sessionId ?? f.sessionId, 'supply test-owned sessionId');
      sql = sql.replaceAll('<SESSION_ID>', integerId(sessionId ?? f.sessionId)).replaceAll('123456789', integerId(sessionId ?? f.sessionId));
    }
    if (sql.includes('00000000-0000-0000-0000-000000000005')) {
      need(f.workItemId && /^[0-9a-f-]{36}$/i.test(f.workItemId), 'supply valid signed fixture workItemId');
      sql = sql.replaceAll('00000000-0000-0000-0000-000000000005', f.workItemId);
    }
    expect(!/<(?:SESSION|TEST_OWNER)_ID>/.test(sql), 'Unresolved SQL placeholder').toBe(true);
    const statements = sql.split(';').map(part => part.trim()).filter(Boolean);
    const rows: Row[] = [];
    for (let index = 0; index < statements.length; index++) {
      const result = await this.read(statements[index]);
      rows.push(...result.map(row => statements.length > 1 ? { ...row, __statement: index } : row));
    }
    return rows;
  }
}

export interface TimedEvent extends SseEvent { receivedAtUtc: string }
export interface O05Turn extends Turn { events: TimedEvent[]; failed: boolean; error?: Row; status: number }
export interface StreamOptions { model?: string; retryLatest?: boolean; expectedError?: boolean; timeout?: number }
export class O05Api extends OctoberApi {
  constructor(request: APIRequestContext, id: string, target: O05Arm & { baseURL: string }, identity: Identity,
    readonly setup: O05Profile, readonly runInfo: TestInfo, alias: string, readonly ignoreTLS = true) {
    super(request, id, target, identity, setup, runInfo, alias, { titlePrefix: 'QA-OCT05', logTag: 'oct05', missingRolesAreBlocked: true });
    this.evidence.environment = setup.environmentName;
    this.evidence.startedAtUtc = new Date().toISOString();
    this.evidence.clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  override async authenticate(): Promise<void> {
    const countCase = Number(this.caseId.split('-')[1]);
    if (countCase >= 25 && countCase <= 43) need(Array.isArray(this.identity.allowedInstanceIds)
      && Array.isArray(this.identity.allowedScopeIds), 'Corporate count case requires explicit effective instance/scope ID arrays; null parameter blocks are Local-only');
    await super.authenticate();
  }
  async response(method: 'get' | 'post' | 'patch', endpoint: string, data?: unknown, timeout = 240_000) {
    const result = await this.safe(() => this.request[method](`${this.arm.baseURL}${endpoint}`,
      { headers: this.headers, data, timeout }));
    this.evidence.http.push({ endpoint: endpoint.split('?')[0], method, status: result.status(), atUtc: new Date().toISOString() });
    return result;
  }
  async get<T = Row>(endpoint: string): Promise<T> { return this.parsed<T>(await this.response('get', endpoint), endpoint.split('?')[0]); }
  async raw(endpoint: string, extra: Record<string, string> = {}): Promise<{ status: number; headers: IncomingHttpHeaders; body: Buffer }> {
    return rawHttp(`${this.arm.baseURL}${endpoint}`, 'GET', { ...this.headers, ...extra }, '', this.ignoreTLS);
  }
  override async ask(prompt: string, sessionId = '', options: StreamOptions = {}): Promise<O05Turn> {
    if (!sessionId) sessionId = await this.newSession();
    integerId(sessionId);
    // Verify ownership even for prepared sessions; they are never added to the cleanup list.
    await this.get(`/chat/sessions/${sessionId}`);
    const payload = `{"query":${JSON.stringify(prompt)},"sessionId":${sessionId},"retryLatest":${options.retryLatest ?? false},"includeAnswerLog":true,"isAutomation":false${options.model ? `,"model":${JSON.stringify(options.model)}` : ''}}`;
    const parser = new SseParser();
    const events: TimedEvent[] = [];
    const result = await rawHttp(`${this.arm.baseURL}/chat/stream`, 'POST', {
      ...this.headers, 'Content-Type': 'application/json', Accept: 'text/event-stream', 'Accept-Encoding': 'identity'
    }, payload, this.ignoreTLS, options.timeout ?? 300_000, chunk => {
      const previous = parser.events.length;
      parser.feed(chunk);
      for (const event of parser.events.slice(previous)) events.push({ ...event, receivedAtUtc: new Date().toISOString() });
    });
    this.evidence.http.push({ endpoint: '/chat/stream', method: 'POST', status: result.status, atUtc: new Date().toISOString() });
    const observed: Row = { prompt: redact(prompt), sessionId, status: result.status, retryLatest: options.retryLatest ?? false,
      events: events.map(e => ({ type: e.type, receivedAtUtc: e.receivedAtUtc })) };
    this.evidence.turns.push(observed);
    expect(result.status, 'Chat stream HTTP status; body omitted').toBe(200);
    expect(result.headers['content-type']).toContain('text/event-stream');
    expect(result.headers['content-encoding'], 'SSE must remain uncompressed').toBeUndefined();
    expect(events.some(e => e.data === '[DONE]'), 'Complete SSE DONE frame required').toBe(true);
    const initial = events.find(e => e.type === 'session');
    expect(Boolean(initial), 'Initial session event required').toBe(true);
    const session = parseJson<Row>(initial!.data);
    expect(integerId(session.sessionId)).toBe(sessionId);
    const messageId = integerId(session.assistantMessageId);
    integerId(session.userMessageId);
    expect(Number.isInteger(session.answerRevision)).toBe(true);
    expect(Number.isFinite(Date.parse(session.createdAtUtc))).toBe(true);
    observed.messageId = messageId;
    const errors = events.filter(e => e.type === 'error');
    const failed = errors.length > 0;
    if (failed) observed.error = redact(errors.map(e => e.data).join('\n')).slice(0, 1500);
    expect(failed, options.expectedError ? 'Controlled arm must emit an error, not Complete' : 'Unexpected SSE error; see safe evidence').toBe(options.expectedError ?? false);
    let row: Row | undefined;
    let log: Row = {};
    await expect.poll(async () => {
      const rows = await this.get<Row[]>(`/chat/sessions/${sessionId}/messages`);
      row = rows.find(r => integerId(r.id) === messageId);
      if (failed) return String(row?.status).toLowerCase() === 'error';
      if (String(row?.status).toLowerCase() === 'error') throw new Error('Persisted assistant Error after SSE completion');
      if (String(row?.status).toLowerCase() !== 'complete') return false;
      const response = await this.response('get', `/chat/messages/${messageId}/answer-log`);
      if (response.status() === 404 || response.status() === 204) return false;
      log = await this.parsed<Row>(response, '/chat/messages/{id}/answer-log');
      return Object.keys(log).length > 0;
    }, { timeout: 90_000, intervals: [200, 500, 1000, 2000], message: 'Persisted final status and diagnostics before next dependent prompt' }).toBe(true);
    let answer = '';
    for (const e of events.filter(e => e.type === 'message' && e.data !== '[DONE]')) {
      const value = parseJson<Row>(e.data);
      if (typeof value.token === 'string') answer += value.token;
    }
    if (!failed) {
      expect(typeof row!.content === 'string' && row!.content.trim().length > 0, 'Nonempty persisted answer required').toBe(true);
      if (answer) expect(row!.content.trim() === answer.trim(), 'Stream tokens must agree with persisted content').toBe(true);
      answer = row!.content;
    }
    const turn: O05Turn = { sessionId, messageId, answer, citations: row!.citations ?? [], log, events, failed,
      error: failed ? parseJson<Row>(errors[0].data) : undefined, status: result.status };
    const file = this.setup.diagnosticDirectory ? path.join(this.setup.diagnosticDirectory, `${messageId}.json`) : '';
    if (file && fs.existsSync(file)) {
      const d = parseJson<Diagnostic>(fs.readFileSync(file, 'utf8'));
      expect(integerId(d.sessionId)).toBe(sessionId); expect(integerId(d.assistantMessageId)).toBe(messageId);
      expect(Boolean(d.source?.trim()) && Array.isArray(d.toolCalls), 'Real diagnostic source and tool calls required').toBe(true);
      turn.diagnostic = d;
    }
    observed.answer = redact(answer);
    observed.observedTurnStatus = failed ? 'error' : 'complete';
    observed.routing = { responseSource: log.responseSource, routing: log.routing, redirect: log.redirect };
    observed.tools = (log.agent?.steps ?? []).map((s: Row) => ({ toolName: s.toolName, args: redact(s.toolArgsSummary ?? '') }));
    observed.citationCount = turn.citations.length;
    if (turn.diagnostic) observed.diagnostic = { source: turn.diagnostic.source, provider: turn.diagnostic.provider,
      toolApi: turn.diagnostic.toolApi, tools: turn.diagnostic.toolCalls.map(c => ({ toolName: c.toolName,
        collection: c.args.collection, groupBy: c.args.groupBy, fromDate: c.args.fromDate, toDate: c.args.toDate })) };
    console.info(`[oct05] ${this.caseId}: message=${messageId}, turn=${failed ? 'error' : 'complete'}`);
    return turn;
  }
}

/** Node raw transport: no automatic decompression, incremental UTF-8/SSE arrival timestamps. */
export function rawHttp(url: string, method: string, headers: Record<string, string>, data: string,
  ignoreTLS: boolean, timeout = 240_000, onChunk?: (chunk: string) => void): Promise<{ status: number; headers: IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const transport = new URL(url).protocol === 'https:' ? httpsRequest : httpRequest;
    const request = transport(url, { method, headers: { ...headers, ...(data ? { 'Content-Length': String(Buffer.byteLength(data)) } : {}) },
      rejectUnauthorized: !ignoreTLS }, response => {
      const chunks: Buffer[] = []; const decoder = new StringDecoder('utf8'); let size = 0;
      response.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 20_000_000) { response.destroy(); reject(new Error('Raw response exceeds 20 MB bound')); return; }
        chunks.push(chunk);
        if (onChunk) { try { onChunk(decoder.write(chunk)); } catch { response.destroy(); reject(new Error('SSE parsing failed; raw content omitted')); } }
      });
      response.on('end', () => { if (onChunk) onChunk(decoder.end()); clearTimeout(deadline);
        resolve({ status: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks) }); });
      response.on('error', () => { clearTimeout(deadline); reject(new Error('Raw response transport failed; credentials/body omitted')); });
      response.on('aborted', () => { clearTimeout(deadline); reject(new Error('Raw response aborted before completion')); });
    });
    const deadline = setTimeout(() => request.destroy(), timeout);
    request.on('error', () => { clearTimeout(deadline); reject(new Error('Raw HTTP failed/deadline exceeded; credentials/body omitted')); });
    request.end(data || undefined);
  });
}

export interface Scenario {
  source: Case;
  profile: O05Profile;
  fixture: Fixture;
  request: APIRequestContext;
  info: TestInfo;
  target: O05Arm & { baseURL: string };
  identity: Identity;
  api: O05Api;
  db: OctoberOracle;
  clients: O05Api[];
  client: (name: string, alias?: string) => Promise<O05Api>;
  ask: (index: number, sessionId?: string, options?: StreamOptions) => Promise<O05Turn>;
  query: (label: string, parameters?: Row) => Promise<Row[]>;
}
export type Handler = (scenario: Scenario) => Promise<void>;
export interface Registration { arm: string; handler: Handler; controlled?: boolean }

/** An operator supplies the real fixture; this contract never invents a product fault endpoint. */
export interface ControlledFixture {
  prepare(context: Scenario): Promise<void>;
  step(name: string, context: Scenario): Promise<Row>;
  restore(context: Scenario): Promise<void>;
}
export async function controlled(s: Scenario, run: (driver: ControlledFixture) => Promise<void>): Promise<void> {
  need(s.target.isolated && s.fixture.adapterModule, `${s.source.id}: isolated deployment and real controlled fixture adapterModule required`);
  const file = path.resolve(s.fixture.adapterModule);
  need(fs.existsSync(file), `controlled fixture module is unavailable for ${s.source.id}`);
  const factory = require(file).createFixture;
  expect(typeof factory).toBe('function');
  const driver: ControlledFixture = await factory(s.source.id);
  expect(['prepare', 'step', 'restore'].every(k => typeof (driver as any)[k] === 'function'), 'Fixture must support prepare/step/restore').toBe(true);
  let originalError: unknown;
  try { await driver.prepare(s); await run(driver); }
  catch (error) { originalError = error; throw error; }
  finally {
    try { await driver.restore(s); s.api.evidence.fixtureRestore = 'completed'; }
    catch { s.api.evidence.fixtureRestore = 'failed';
      s.info.annotations.push({ type: 'fixture-restore-failure', description: 'Controlled fixture restore failed; operator intervention required' });
      if (!originalError || s.info.annotations.some(a => a.type === 'skip')) {
        s.info.expectedStatus = 'passed';
        throw new Error('Controlled fixture restore failed; operator intervention required');
      }
    }
  }
}
export async function observation(s: Scenario, driver: ControlledFixture, name: string): Promise<Row> {
  const value = await driver.step(name, s);
  need(value?.source && value.observedAtUtc && value.caseId === s.source.id,
    `${name}: fixture must return real case-correlated, timestamped observations`);
  expect(Number.isFinite(Date.parse(value.observedAtUtc))).toBe(true);
  s.api.evidence.fixtureSteps ??= [];
  s.api.evidence.fixtureSteps.push({ name, source: redact(value.source), observedAtUtc: value.observedAtUtc });
  return value;
}
export function companion(s: Scenario, id: string): void {
  const file = s.profile.companionReports?.[id];
  need(file && fs.existsSync(file), `${id}: execute real companion gate and supply its assertion-execution report`);
  const report = parseJson<Row>(fs.readFileSync(file, 'utf8'));
  need(report.caseId === id && report.source && report.gatesVerified && report.assertionsExecuted > 0,
    `${id}: silent .NET gate return is not proof; verify fixture and assertion execution`);
  expect(report.failed).toBe(0); expect(report.skipped).toBe(0); expect(report.passed).toBeGreaterThan(0);
  need(report.commit === HEAD && report.observedAtUtc, `${id}: companion evidence must identify current build and run timestamp`);
  expect(Number.isFinite(Date.parse(report.observedAtUtc))).toBe(true);
  if (id === 'O05-98') {
    need(report.ui?.source && report.ui.desktopCommit === HEAD, 'real Desktop overloaded-error wording capture required');
    expect(/Anthropic[\s\S]*529[\s\S]*Overloaded/i.test(report.ui.visibleText)).toBe(true);
    expect(report.ui.partialTextLabelledComplete).toBe(false);
  }
  if (id === 'O05-100') {
    need(report.ui?.source && report.ui.desktopCommit === HEAD, 'real main chat and Sidecar unloaded draft capture required');
    for (const surface of ['main', 'sidecar']) {
      const actual = report.ui[surface]; need(actual, `${surface}: actual unloaded-card observations required`);
      expect(actual.olderMessagesLoadedBeforeUpdate).toBe(false);
      expect(actual.fetchedDraftAndSchema).toBe(true); expect(actual.sameDraftIdRetained).toBe(true);
      expect(actual.updatedDescription).toBe('QA-OCT05 unloaded draft updated');
      expect(actual.oldMessageSourcesAndPositionRetained).toBe(true); expect(actual.submitted).toBe(false);
    }
    need(report.ui.negativeFetch?.fixtureVerified, 'separate missing/gone draft fetch fixture required');
    expect(report.ui.negativeFetch.diagnosticLogged).toBe(true); expect(report.ui.negativeFetch.crashed).toBe(false);
  }
  s.api.evidence.companions ??= [];
  s.api.evidence.companions.push({ caseId: id, source: redact(report.source), passed: report.passed,
    assertionsExecuted: report.assertionsExecuted, observedAtUtc: report.observedAtUtc });
}
