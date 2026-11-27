import { APIRequestContext, APIResponse } from '@playwright/test';
import { readFile, stat } from 'node:fs/promises';
import { request as httpRequest, IncomingHttpHeaders } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { brotliDecompressSync } from 'node:zlib';
import { test, expect } from '../testLogger';
import { AuthRepository } from '../../src/api/repositories/AuthRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { S30CorporateDbRepository, S30GraphRepository } from '../../src/testing/repositories/S30CorporateDbRepository';

loadEnvOnce();
const baseUrl = (process.env.API_BASE_URL ?? 'https://localhost:5199').replace(/\/$/, '');
// These APIs contain personal chat data and credentials; keep diagnostic output limited to metadata.
test.use({ trace: 'off' });

interface Session {
  id: unknown;
  createdUtc: string;
  updatedUtc: string;
  lastMessageUtc: string | null;
  archived: boolean;
  isDeleted: boolean;
}
interface Message {
  id: unknown;
  sessionId: unknown;
  createdUtc: string;
  citations: Array<{ graphId: string }>;
  attachments: Array<{ id: unknown }>;
}
interface Context { headers: Record<string, string>; ownerId: string; roles: string[]; groups: string[] }

function log(caseId: string, stage: string, details: Record<string, unknown>): void {
  console.info(`[s30] ${caseId} ${stage}: ${JSON.stringify(details)}`);
}

function id(value: unknown): string {
  expect(typeof value === 'string' || (typeof value === 'number' && Number.isSafeInteger(value)),
    'IDs must preserve their integer precision').toBe(true);
  const text = String(value);
  expect(/^[1-9]\d*$/.test(text), 'Expected a positive integer ID').toBe(true);
  return BigInt(text).toString();
}

function json<T>(body: string): T {
  // Quote large integer tokens before JSON.parse rounds PostgreSQL bigint IDs. Quoted strings stay intact.
  const preserved = body.replace(/"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, (token) => {
    if (/^-?\d+$/.test(token) && (BigInt(token) > BigInt(Number.MAX_SAFE_INTEGER)
      || BigInt(token) < BigInt(Number.MIN_SAFE_INTEGER))) return `"${token}"`;
    return token;
  });
  try { return JSON.parse(preserved) as T; }
  catch { throw new Error('Response is not valid JSON; body omitted from diagnostics'); }
}

async function call(action: () => Promise<APIResponse>, caseId: string, endpoint: string): Promise<APIResponse> {
  try { return await action(); }
  catch { throw new Error(`${caseId}: transport failed for ${endpoint}; headers and body omitted`); }
}

async function parsed<T>(response: APIResponse, caseId: string, endpoint: string, status = 200): Promise<T> {
  log(caseId, 'HTTP', { endpoint, status: response.status() });
  expect(response.status(), `${caseId}: ${endpoint}`).toBe(status);
  return json<T>(await response.text());
}

async function corporate(request: APIRequestContext, caseId: string, target = baseUrl,
  tokenOverride?: string, role: 'admin' | 'user' = 'admin'): Promise<Context> {
  let token = tokenOverride ?? process.env.S30_ACCESS_TOKEN ?? process.env.CHAT_FEEDBACK_ACCESS_TOKEN;
  if (!token) {
    try { token = (await new AuthTokenProvider(request).getToken(role)).accessToken; }
    catch { throw new Error(`${caseId}: existing Corporate ${role} authentication failed; check AUTH_* settings`); }
  }
  token = token.trim().replace(/^Bearer\s+/i, '');
  const repository = new AuthRepository(request, target).withBearerToken(token);
  const mode = await parsed<{ mode: string }>(await call(() => repository.getModeRaw(), caseId, '/auth/mode'), caseId, '/auth/mode');
  expect(mode.mode, 'S30 requires Corporate mode').toBe('Corporate');
  const me = await parsed<{ id: string; roles: string[]; groups: string[] }>(
    await call(() => repository.getMeRaw(), caseId, '/auth/me'), caseId, '/auth/me');
  expect(typeof me.id === 'string' && me.id.length > 0).toBe(true);
  expect(Array.isArray(me.roles)).toBe(true);
  expect(me.roles.some((r) => ['admin', 'manager', 'user', 'viewer'].includes(r.toLowerCase())), 'ChatRead role').toBe(true);
  if (role === 'admin') expect(me.roles.map((r) => r.toLowerCase())).toContain('admin');
  return { ownerId: me.id, roles: me.roles, groups: me.groups,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } };
}

async function database(): Promise<S30CorporateDbRepository> {
  const db = new S30CorporateDbRepository();
  const schema = await db.schema();
  for (const [table, column] of [['session', 'owner_id'], ['message', 'created_utc'],
    ['message_citation', 'graph_id'], ['message_attachment', 'attachment_id']]) {
    test.skip(!schema.some((r) => r.table_name === table && r.column_name === column),
      `Blocked: PostgreSQL schema is missing chat.${table}.${column}`);
  }
  return db;
}

async function list<T>(request: APIRequestContext, context: Context, caseId: string, endpoint: string,
  target = baseUrl): Promise<T[]> {
  const response = await call(() => request.get(`${target}${endpoint}`, { headers: context.headers }), caseId, endpoint);
  const rows = await parsed<T[]>(response, caseId, endpoint);
  expect(Array.isArray(rows), `${caseId}: expected a JSON array`).toBe(true);
  log(caseId, 'rows', { count: rows.length });
  return rows;
}

async function badRequest(request: APIRequestContext, context: Context, caseId: string, endpoint: string): Promise<void> {
  const response = await call(() => request.get(`${baseUrl}${endpoint}`, { headers: context.headers }), caseId, endpoint);
  log(caseId, 'validation', { endpoint, status: response.status() });
  expect(response.status()).toBe(400);
}

const ids = (rows: Array<{ id: unknown }>): string[] => rows.map((row) => id(row.id));
function unique(rows: Array<{ id: unknown }>): void { expect(new Set(ids(rows)).size).toBe(rows.length); }
function time(value: string): bigint {
  expect(typeof value === 'string' && Number.isFinite(Date.parse(value)), 'Expected an ISO timestamp').toBe(true);
  const fraction = /\.(\d+)(?:Z|[+-]\d\d:\d\d)$/.exec(value)?.[1] ?? '';
  return BigInt(Math.floor(Date.parse(value) / 1000)) * 1_000_000_000n + BigInt(fraction.padEnd(9, '0').slice(0, 9));
}
function sorted(rows: Array<{ id: unknown }>, timestamps: string[], descending: boolean): void {
  for (let i = 1; i < rows.length; i++) {
    const previous = time(timestamps[i - 1]);
    const current = time(timestamps[i]);
    const before = previous === current ? BigInt(id(rows[i - 1].id)) > BigInt(id(rows[i].id)) : previous > current;
    expect(descending ? before : !before, 'Rows must follow the timestamp and ID order').toBe(true);
  }
}
const activity = (row: Session): string => row.lastMessageUtc ?? row.createdUtc;

async function ensureSessions(request: APIRequestContext, context: Context, db: S30CorporateDbRepository,
  caseId: string, archived: boolean, minimum: number, created: string[]): Promise<void> {
  const current = await db.sessions(context.ownerId, archived);
  for (let index = current.length; index < minimum; index++) {
    const response = await call(() => request.post(`${baseUrl}/chat/sessions`, {
      headers: context.headers, data: { title: `QA ${caseId} ${Date.now()} ${index}`, origin: 'bench' }
    }), caseId, '/chat/sessions');
    const row = await parsed<Session>(response, caseId, '/chat/sessions', 201);
    const sessionId = id(row.id);
    created.push(sessionId);
    if (archived) {
      const patched = await call(() => request.patch(`${baseUrl}/chat/sessions/${sessionId}`, {
        headers: context.headers, data: { archived: true }
      }), caseId, '/chat/sessions/{id}');
      expect(patched.status()).toBe(204);
    }
  }
  log(caseId, 'fixture', { createdCount: created.length });
}

async function cleanup(request: APIRequestContext, context: Context, caseId: string, created: string[]): Promise<void> {
  const failed: string[] = [];
  for (const sessionId of created) {
    try {
      const response = await request.delete(`${baseUrl}/chat/sessions/${sessionId}`, { headers: context.headers });
      if (response.status() !== 204) failed.push(sessionId);
    } catch { failed.push(sessionId); }
  }
  log(caseId, 'cleanup', { createdCount: created.length, failedIds: failed });
  expect(failed, 'Only sessions created by this test must be cleaned up').toHaveLength(0);
}

test('S30-05: active session offset/keyset pages, validation and Corporate ownership', async ({ request }) => {
  const caseId = 'S30-05';
  const context = await corporate(request, caseId);
  const db = await database();
  const created: string[] = [];
  try {
    await ensureSessions(request, context, db, caseId, false, 6, created);
    const snapshot = await db.sessions(context.ownerId, false);
    test.skip(BigInt(snapshot[0].total_count) > 5000n, 'Blocked: increase the bounded metadata snapshot for this fixture');
    const full = await list<Session>(request, context, caseId, '/chat/sessions');
    unique(full);
    expect(ids(full)).toEqual(snapshot.map((row) => row.id));
    expect(full.every((row) => row.archived === false && row.isDeleted === false)).toBe(true);
    sorted(full, full.map(activity), true);
    const foreign = await db.foreignSession(context.ownerId);
    if (foreign) expect(ids(full)).not.toContain(foreign);

    const first = await list<Session>(request, context, caseId, '/chat/sessions?limit=2&offset=0');
    const second = await list<Session>(request, context, caseId, '/chat/sessions?limit=2&offset=2');
    expect(ids(first)).toEqual(ids(full.slice(0, 2)));
    expect(ids(second)).toEqual(ids(full.slice(2, 4)));
    unique([...first, ...second]);
    const cursor = first[first.length - 1];
    const query = new URLSearchParams({ limit: '2', beforeActivityUtc: activity(cursor), beforeId: id(cursor.id) });
    const keyset = await list<Session>(request, context, caseId, `/chat/sessions?${query}`);
    expect(ids(keyset)).toEqual(ids(second));
    unique([...first, ...keyset]);
    for (const invalid of ['limit=0', 'offset=-1', `limit=2&beforeId=${id(cursor.id)}`,
      `limit=2&beforeActivityUtc=${encodeURIComponent(activity(cursor))}`]) {
      await badRequest(request, context, caseId, `/chat/sessions?${invalid}`);
    }
    const capped = await list<Session>(request, context, caseId, '/chat/sessions?limit=501');
    expect(ids(capped)).toEqual(ids(full.slice(0, 500)));
  } finally { await cleanup(request, context, caseId, created); }
});

test('S30-06: archived session pages retain order and reject invalid parameters', async ({ request }) => {
  const caseId = 'S30-06';
  const context = await corporate(request, caseId);
  const db = await database();
  const created: string[] = [];
  try {
    await ensureSessions(request, context, db, caseId, true, 3, created);
    const snapshot = await db.sessions(context.ownerId, true);
    test.skip(BigInt(snapshot[0].total_count) > 5000n, 'Blocked: increase the bounded archive snapshot for this fixture');
    const full = await list<Session>(request, context, caseId, '/chat/sessions/archived');
    expect(ids(full)).toEqual(snapshot.map((row) => row.id));
    expect(full.every((row) => row.archived === true && row.isDeleted === false)).toBe(true);
    unique(full);
    sorted(full, full.map((row) => row.updatedUtc), true);
    const first = await list<Session>(request, context, caseId, '/chat/sessions/archived?limit=2&offset=0');
    const second = await list<Session>(request, context, caseId, '/chat/sessions/archived?limit=2&offset=2');
    expect(ids(first)).toEqual(ids(full.slice(0, 2)));
    expect(ids(second)).toEqual(ids(full.slice(2, 4)));
    unique([...first, ...second]);
    for (const invalid of ['limit=0', 'offset=-1']) {
      await badRequest(request, context, caseId, `/chat/sessions/archived?${invalid}`);
    }
    const capped = await list<Session>(request, context, caseId, '/chat/sessions/archived?limit=501');
    expect(ids(capped)).toEqual(ids(full.slice(0, 500)));
  } finally { await cleanup(request, context, caseId, created); }
});

test('S30-07: message pages preserve citation/attachment ownership and cursor boundaries', async ({ request }) => {
  const caseId = 'S30-07';
  const context = await corporate(request, caseId);
  const db = await database();
  const sessionId = await db.messageFixture(context.ownerId, process.env.S30_07_SESSION_ID);
  test.skip(!sessionId, 'Blocked: no owned session with >=5 messages, a citation and an attachment was found');
  const foreignId = await db.foreignMessage(sessionId!, context.ownerId);
  test.skip(!foreignId, 'Blocked: another owned conversation with a message is required for the foreign cursor');
  const snapshot = await db.messages(sessionId!, context.ownerId);
  test.skip(BigInt(snapshot[0].total_count) > 5000n, 'Blocked: increase the bounded message snapshot for this fixture');
  const citations = await db.citations(sessionId!, context.ownerId);
  const attachments = await db.attachments(sessionId!, context.ownerId);
  const path = `/chat/sessions/${sessionId}/messages`;
  const full = await list<Message>(request, context, caseId, path);
  expect(ids(full)).toEqual(snapshot.map((row) => row.id));
  unique(full);
  sorted(full, full.map((row) => row.createdUtc), false);
  for (const row of full) {
    expect(id(row.sessionId)).toBe(sessionId);
    expect(Object.keys(row).some((key) => ['answerlogjson', 'searchvector', 'answer_log_json', 'search_vector']
      .includes(key.toLowerCase()))).toBe(false);
    expect(Array.isArray(row.citations) && Array.isArray(row.attachments)).toBe(true);
    expect(row.citations.map((citation) => citation.graphId).sort()).toEqual(
      citations.filter((citation) => citation.message_id === id(row.id)).map((citation) => citation.graph_id).sort());
    expect(row.attachments.map((attachment) => id(attachment.id))).toEqual(
      attachments.filter((attachment) => attachment.message_id === id(row.id)).map((attachment) => attachment.attachment_id));
  }
  const first = await list<Message>(request, context, caseId, `${path}?limit=2`);
  const second = await list<Message>(request, context, caseId, `${path}?limit=2&before=${id(first[0].id)}`);
  expect(ids(first)).toEqual(ids(full.slice(-2)));
  expect(ids(second)).toEqual(ids(full.slice(-4, -2)));
  unique([...first, ...second]);
  for (const page of [first, second]) {
    sorted(page, page.map((row) => row.createdUtc), false);
    for (const row of page) {
      const original = full.find((message) => id(message.id) === id(row.id))!;
      expect(JSON.stringify(row.citations) === JSON.stringify(original.citations), 'Citation metadata must stay with its message').toBe(true);
      expect(JSON.stringify(row.attachments) === JSON.stringify(original.attachments), 'Attachments must stay with their message').toBe(true);
    }
  }
  for (const invalid of ['before=0', 'limit=0']) await badRequest(request, context, caseId, `${path}?${invalid}`);
  expect((await list<Message>(request, context, caseId, `${path}?limit=2&before=${foreignId}`)).length).toBe(0);
  expect(ids(await list<Message>(request, context, caseId, `${path}?limit=501`))).toEqual(ids(full.slice(-500)));
  log(caseId, 'fixture verified', { sessionId, messageCount: full.length,
    citationCount: citations.length, attachmentCount: attachments.length });
});

async function rawGet(url: string, headers: Record<string, string>, ignoreHTTPSErrors: boolean):
Promise<{ status: number; headers: IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const transport = new URL(url).protocol === 'https:' ? httpsRequest : httpRequest;
    const req = transport(url, { headers, rejectUnauthorized: !ignoreHTTPSErrors }, (response) => {
      const chunks: Buffer[] = [];
      let size = 0;
      response.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 10_000_000) response.destroy(new Error('Response exceeds the bounded raw capture'));
        else chunks.push(chunk);
      });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on('error', () => reject(new Error('Raw HTTP response failed; headers/body omitted')));
    });
    req.setTimeout(30_000, () => req.destroy(new Error('Raw HTTP request timed out')));
    req.on('error', () => reject(new Error('Raw HTTP request failed; headers/body omitted')));
    req.end();
  });
}

test('S30-08: Brotli raw bytes decode once and uncompressed JSON stays compact', async ({ request, ignoreHTTPSErrors }) => {
  const caseId = 'S30-08';
  const context = await corporate(request, caseId);
  const url = `${baseUrl}/chat/sessions?limit=5`;
  const compressed = await rawGet(url, { ...context.headers, 'Accept-Encoding': 'br' }, ignoreHTTPSErrors);
  expect(compressed.status).toBe(200);
  expect(compressed.headers['content-encoding']).toBe('br');
  let decoded: Buffer;
  try { decoded = brotliDecompressSync(compressed.body); }
  catch { throw new Error('Raw response is not valid Brotli'); }
  const compressedRows = json<Session[]>(decoded.toString('utf8'));
  expect(Array.isArray(compressedRows)).toBe(true);
  test.skip(compressedRows.length === 0, 'Blocked: nonempty owned sessions are required for meaningful compression coverage');
  expect(compressedRows.length).toBeLessThanOrEqual(5);
  const plain = await rawGet(url, context.headers, ignoreHTTPSErrors);
  expect(plain.status).toBe(200);
  expect(plain.headers['content-encoding']).toBeUndefined();
  const text = plain.body.toString('utf8');
  const plainRows = json<Session[]>(text);
  expect(Array.isArray(plainRows)).toBe(true);
  expect(ids(plainRows)).toEqual(ids(compressedRows));
  const compact = text.replace(/"(?:\\.|[^"\\])*"|\s+/g, (token) => token.startsWith('"') ? token : '');
  expect(text.trim() === compact, 'JSON must contain no formatting whitespace outside strings').toBe(true);
  log(caseId, 'compression', { rowCount: plainRows.length, compressedBytes: compressed.body.length,
    uncompressedBytes: plain.body.length, encoding: compressed.headers['content-encoding'] });
});

test('S30-09: separate Corporate configurations gate Swagger and log their startup state', async ({ request }) => {
  const caseId = 'S30-09';
  const disabledUrl = process.env.S30_09_DISABLED_BASE_URL?.replace(/\/$/, '');
  const enabledUrl = process.env.S30_09_ENABLED_BASE_URL?.replace(/\/$/, '');
  const disabledLog = process.env.S30_09_DISABLED_LOG_PATH;
  const enabledLog = process.env.S30_09_ENABLED_LOG_PATH;
  test.skip(!disabledUrl || !enabledUrl || !disabledLog || !enabledLog,
    'Blocked: S30_09_DISABLED/ENABLED_BASE_URL and S30_09_DISABLED/ENABLED_LOG_PATH must name separate Corporate servers and startup logs');
  expect(disabledUrl).not.toBe(enabledUrl);
  const disabled = await corporate(request, caseId, disabledUrl!);
  const enabled = await corporate(request, caseId, enabledUrl!);
  const disabledText = await readFile(disabledLog!, 'utf8');
  const enabledText = await readFile(enabledLog!, 'utf8');
  expect(/Swagger\/OpenAPI endpoints disabled[^\r\n]*environment Production/i.test(disabledText),
    'Disabled startup must confirm Production with Swagger disabled').toBe(true);
  expect(/Swagger\/OpenAPI endpoints enabled/i.test(enabledText), 'Enabled startup log evidence').toBe(true);
  for (const path of ['/swagger', '/swagger/v1/swagger.json']) {
    const off = await call(() => request.get(`${disabledUrl}${path}`, { headers: disabled.headers }), caseId, path);
    log(caseId, 'Swagger disabled', { endpoint: path, status: off.status() });
    expect(off.status()).toBe(404);
    const on = await call(() => request.get(`${enabledUrl}${path}`, { headers: enabled.headers }), caseId, path);
    log(caseId, 'Swagger enabled', { endpoint: path, status: on.status() });
    expect(on.status()).toBe(200);
    expect(new URL(on.url()).origin).toBe(new URL(enabledUrl!).origin);
    if (path.endsWith('.json')) {
      const schema = json<{ openapi?: string; swagger?: string; paths: unknown }>(await on.text());
      expect(typeof (schema.openapi ?? schema.swagger) === 'string' && typeof schema.paths === 'object').toBe(true);
    } else expect(on.headers()['content-type']).toContain('text/html');
  }
});

test('S30-19: isolated hops=3 retrieval returns chunks twice and warns only on the first call', async ({ request }) => {
  const caseId = 'S30-19';
  const graph = new S30GraphRepository();
  const schema = await graph.schema();
  test.skip(!['DataItem', 'Chunk'].every((label) => schema.labels.includes(label))
    || !['HAS_CHUNK', 'NEXT'].every((relationship) => schema.relationships.includes(relationship)),
  'Blocked: Neo4j needs the indexed DataItem/Chunk and HAS_CHUNK/NEXT schema');
  const fixture = await graph.hopFixture(process.env.S30_19_SOURCE ?? 'navigator');
  test.skip(!fixture, 'Blocked: no indexed document with an embedding and two NEXT edges was found');
  log(caseId, 'graph fixture', { source: fixture!.source, instanceId: fixture!.instanceId, indexedTwoHopChain: true });
  test.skip(process.env.S30_19_ISOLATED !== 'true' || !process.env.S30_19_LOG_PATH,
    'Blocked: set S30_19_ISOLATED=true and S30_19_LOG_PATH for a freshly restarted isolated Corporate LocalApi with Hops=3 and RerankerTelemetry=true');
  const target = (process.env.S30_19_BASE_URL ?? baseUrl).replace(/\/$/, '');
  const context = await corporate(request, caseId, target);
  const logPath = process.env.S30_19_LOG_PATH!;
  expect((await stat(logPath)).isFile()).toBe(true);
  const warning = 'Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops';
  const count = async (): Promise<number> => (await readFile(logPath, 'utf8')).split(warning).length - 1;
  const baseline = await count();
  const data = { query: process.env.S30_19_QUERY ?? fixture!.query, sources: [fixture!.source], limit: 10 };
  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await call(() => request.post(`${target}/bench/rerank`, {
      headers: context.headers, data, timeout: 120_000
    }), caseId, '/bench/rerank');
    test.skip(response.status() === 404, 'Blocked: target LocalApi has telemetry disabled or the benchmark route is unavailable');
    const body = await parsed<{ chunks: number; dataItems: number; elapsedMs: number }>(response, caseId, '/bench/rerank');
    expect(Number.isInteger(body.chunks) && body.chunks > 0, 'Nonempty retrieval must exercise neighbor expansion').toBe(true);
    expect(Number.isInteger(body.dataItems) && body.dataItems >= 0).toBe(true);
    expect(Number.isFinite(body.elapsedMs) && body.elapsedMs >= 0).toBe(true);
    log(caseId, 'benchmark', { attempt, chunks: body.chunks, dataItems: body.dataItems, elapsedMs: body.elapsedMs });
    if (attempt === 1) await expect.poll(async () => await count() - baseline, {
      timeout: 5000, message: 'The first nonempty call must add exactly one hop-cap warning'
    }).toBe(1);
    else {
      // Match the script's logger flush interval before checking that the second call did not warn.
      await new Promise((resolve) => setTimeout(resolve, 500));
      expect(await count() - baseline, 'The second call must not add another hop-cap warning').toBe(1);
    }
  }
});

test('S30-22: SCIM deactivation rejects the next request with the already cached SSO token', async ({ request }) => {
  const caseId = 'S30-22';
  const userId = process.env.S30_22_USER_ID;
  const scimToken = process.env.S30_22_SCIM_TOKEN?.trim().replace(/^Bearer\s+/i, '');
  test.skip(process.env.S30_22_ISOLATED !== 'true' || !userId || !scimToken,
    'Blocked: set S30_22_ISOLATED=true, S30_22_USER_ID and S30_22_SCIM_TOKEN for a dedicated SSO test user');
  const target = (process.env.S30_22_BASE_URL ?? baseUrl).replace(/\/$/, '');
  const admin = await corporate(request, caseId, target);
  // Never fall back to an admin override for the user whose access will be revoked.
  let subjectToken = process.env.S30_22_ACCESS_TOKEN;
  if (!subjectToken) {
    try { subjectToken = (await new AuthTokenProvider(request).getToken('user')).accessToken; }
    catch { throw new Error('S30-22: the existing dedicated user token fixture is unavailable'); }
  }
  const subject = await corporate(request, caseId, target, subjectToken, 'user');
  expect(subject.ownerId, 'SSO token must belong to the explicit dedicated user').toBe(userId);
  expect(subject.ownerId, 'Do not deactivate the main admin').not.toBe(admin.ownerId);
  const db = await database();
  test.skip(await db.activeApiKeys(userId!) > 0, 'Blocked: use a dedicated user with no unrevoked API keys; SCIM deactivation revokes keys');
  const endpoint = `/scim/v2/Users/${encodeURIComponent(userId!)}`;
  const scimHeaders = { Authorization: `Bearer ${scimToken}`, Accept: 'application/scim+json' };
  const original = await parsed<{ active: boolean }>(await call(() => request.get(`${target}${endpoint}`, {
    headers: scimHeaders
  }), caseId, '/scim/v2/Users/{id}'), caseId, '/scim/v2/Users/{id}');
  expect(original.active, 'Dedicated user must start active').toBe(true);
  for (let attempt = 1; attempt <= 3; attempt++) {
    await list<Session>(request, subject, caseId, '/chat/sessions', target);
    const me = await parsed<{ roles: string[]; groups: string[] }>(await call(() => request.get(`${target}/auth/me`, {
      headers: subject.headers
    }), caseId, '/auth/me'), caseId, '/auth/me');
    expect(JSON.stringify(me.roles.slice().sort()) === JSON.stringify(subject.roles.slice().sort()),
      'Repeated requests must retain roles').toBe(true);
    expect(JSON.stringify(me.groups.slice().sort()) === JSON.stringify(subject.groups.slice().sort()),
      'Repeated requests must retain groups').toBe(true);
  }
  const setActive = async (active: boolean): Promise<void> => {
    const response = await call(() => request.patch(`${target}${endpoint}`, {
      headers: scimHeaders,
      data: { schemas: ['urn:ietf:params:scim:api:messages:2.0:PatchOp'],
        Operations: [{ op: 'replace', path: 'active', value: active }] }
    }), caseId, '/scim/v2/Users/{id}');
    const state = await parsed<{ active: boolean }>(response, caseId, '/scim/v2/Users/{id}');
    expect(state.active).toBe(active);
  };
  try {
    await setActive(false);
    // The first request after deactivation reuses the exact warmed token, with no retry or token refresh.
    const denied = await call(() => request.get(`${target}/chat/sessions`, { headers: subject.headers }), caseId, '/chat/sessions');
    log(caseId, 'deactivated access', { status: denied.status() });
    expect([401, 403]).toContain(denied.status());
  } finally {
    await setActive(original.active);
    await list<Session>(request, subject, caseId, '/chat/sessions', target);
    log(caseId, 'restored', { active: true });
  }
});
