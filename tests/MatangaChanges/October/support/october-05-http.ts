import fs from 'fs';
import { brotliDecompressSync } from 'zlib';
import { expect } from '@playwright/test';
import { S30CorporateDbRepository } from '../../../../src/testing/repositories/S30CorporateDbRepository';
import { Row, need, integerId, parseJson } from './october-02-api';
import { ACCESS } from './october-02-oracle';
import { Registration, Scenario, O05Api, postgres, graph, scoped, controlled, observation, companion } from './october-05-runtime';

export const httpCases: Record<string, Registration> = {};
const register = (id: string, arm: string, handler: (s: Scenario) => Promise<void>, fault = false) => {
  httpCases[id] = { arm, handler, controlled: fault };
};
const ids = (rows: Row[]) => rows.map(r => integerId(r.id));
const unique = (rows: Row[]) => expect(new Set(ids(rows)).size, 'No duplicate IDs').toBe(rows.length);
function timestamp(value: string): bigint {
  expect(Number.isFinite(Date.parse(value)), 'Valid UTC timestamp required').toBe(true);
  const fraction = /\.(\d+)(?:Z|[+-]\d\d:\d\d)$/.exec(value)?.[1] ?? '';
  return BigInt(Math.floor(Date.parse(value) / 1000)) * 1_000_000_000n + BigInt(fraction.padEnd(9, '0').slice(0, 9));
}
function sorted(rows: Row[], field: (row: Row) => string, descending = true): void {
  for (let i = 1; i < rows.length; i++) {
    const a = timestamp(field(rows[i - 1])); const b = timestamp(field(rows[i]));
    const first = a === b ? BigInt(integerId(rows[i - 1].id)) > BigInt(integerId(rows[i].id)) : a > b;
    expect(descending ? first : !first, 'Stable timestamp/ID ordering').toBe(true);
  }
}
async function db(s: Scenario): Promise<S30CorporateDbRepository> {
  postgres(); // Validate existing DB_* without printing credentials.
  const result = new S30CorporateDbRepository();
  const schema = await result.schema();
  need(schema.some(r => r.table_name === 'session' && r.column_name === 'owner_id'), 'chat.session ownership migration is missing');
  return result;
}
async function invalid(api: O05Api, endpoint: string): Promise<void> { expect((await api.response('get', endpoint)).status()).toBe(400); }

register('O05-05', 'default', async s => {
  const repository = await db(s);
  const snapshot = await repository.sessions(s.identity.userEntityId, false);
  need(snapshot.length >= 6, 'prepare >=6 stable own active sessions');
  need(BigInt(snapshot[0].total_count) <= 5000n, 'owned history exceeds bounded snapshot; use dedicated fixture user');
  const sourceRows = await postgres().caseQuery(s.source, 'PostgreSQL', s.identity, s.fixture);
  need(sourceRows.length, 'source session oracle returned no rows for this identity');
  const all = await s.api.get<Row[]>('/chat/sessions');
  expect(ids(all)).toEqual(snapshot.map(r => r.id)); unique(all);
  expect(all.every(r => !r.archived && !r.isDeleted)).toBe(true);
  sorted(all, r => r.lastMessageUtc ?? r.createdUtc);
  const first = await s.api.get<Row[]>('/chat/sessions?limit=2&offset=0');
  const second = await s.api.get<Row[]>('/chat/sessions?limit=2&offset=2');
  expect(ids(first)).toEqual(ids(all.slice(0, 2))); expect(ids(second)).toEqual(ids(all.slice(2, 4))); unique([...first, ...second]);
  const cursor = first[first.length - 1];
  const parameters = new URLSearchParams({ limit: '2', beforeActivityUtc: cursor.lastMessageUtc ?? cursor.createdUtc, beforeId: integerId(cursor.id) });
  expect(ids(await s.api.get<Row[]>(`/chat/sessions?${parameters}`))).toEqual(ids(second));
  for (const q of ['limit=0', 'offset=-1', `limit=2&beforeId=${integerId(cursor.id)}`,
    `limit=2&beforeActivityUtc=${encodeURIComponent(cursor.lastMessageUtc ?? cursor.createdUtc)}`]) await invalid(s.api, `/chat/sessions?${q}`);
  expect(ids(await s.api.get<Row[]>('/chat/sessions?limit=501'))).toEqual(ids(all.slice(0, 500)));
  expect((await repository.sessions(s.identity.userEntityId, false)).map(r => r.id)).toEqual(snapshot.map(r => r.id));
  s.api.evidence.fixtureIds = { ownSessionCount: all.length, firstPage: ids(first), secondPage: ids(second) };
});

register('O05-06', 'default', async s => {
  const repository = await db(s);
  const snapshot = await repository.sessions(s.identity.userEntityId, true);
  need(snapshot.length >= 3, 'prepare >=3 archived owned sessions');
  const first = await s.api.get<Row[]>('/chat/sessions/archived?limit=2&offset=0');
  const second = await s.api.get<Row[]>('/chat/sessions/archived?limit=2&offset=2');
  expect(first.length).toBe(2);
  expect(ids([...first, ...second])).toEqual(snapshot.slice(0, 4).map(r => r.id)); unique([...first, ...second]);
  expect([...first, ...second].every(r => r.archived && !r.isDeleted)).toBe(true);
  sorted([...first, ...second], r => r.updatedUtc);
  for (const q of ['limit=0', 'offset=-1']) await invalid(s.api, `/chat/sessions/archived?${q}`);
  s.api.evidence.fixtureIds = { archivedPageIds: ids([...first, ...second]) };
});

register('O05-07', 'default', async s => {
  const repository = await db(s);
  const sessionId = await repository.messageFixture(s.identity.userEntityId, s.fixture.sessionId);
  need(sessionId, 'owned session with >=5 messages, citations and attachment fixture is missing');
  const foreign = await repository.foreignMessage(sessionId, s.identity.userEntityId);
  need(foreign, 'a cursor from another owned session is required');
  const snapshot = await repository.messages(sessionId, s.identity.userEntityId);
  need(BigInt(snapshot[0].total_count) <= 5000n, 'owned conversation exceeds bounded metadata fixture');
  const sourceRows = await postgres().caseQuery(s.source, 'PostgreSQL', s.identity, s.fixture, sessionId);
  need(sourceRows.length >= 5, 'source message query returned insufficient fixture rows');
  const citations = await repository.citations(sessionId, s.identity.userEntityId);
  const attachments = await repository.attachments(sessionId, s.identity.userEntityId);
  const endpoint = `/chat/sessions/${sessionId}/messages`;
  const all = await s.api.get<Row[]>(endpoint); unique(all);
  expect(ids(all)).toEqual(snapshot.map(r => r.id)); sorted(all, r => r.createdUtc, false);
  for (const row of all) {
    expect((row.citations ?? []).map((c: Row) => c.graphId)).toEqual(citations.filter(c => c.message_id === integerId(row.id)).map(c => c.graph_id));
    expect((row.attachments ?? []).map((a: Row) => integerId(a.id))).toEqual(attachments.filter(a => a.message_id === integerId(row.id)).map(a => a.attachment_id));
  }
  const first = await s.api.get<Row[]>(`${endpoint}?limit=2`);
  const second = await s.api.get<Row[]>(`${endpoint}?limit=2&before=${integerId(first[0].id)}`);
  expect(ids(first)).toEqual(ids(all.slice(-2))); expect(ids(second)).toEqual(ids(all.slice(-4, -2))); unique([...first, ...second]);
  for (const row of [...first, ...second]) {
    const original = all.find(r => integerId(r.id) === integerId(row.id))!;
    expect(JSON.stringify(row.citations) === JSON.stringify(original.citations), 'Citation ownership/content remains with its message').toBe(true);
    expect(JSON.stringify(row.attachments) === JSON.stringify(original.attachments), 'Attachment ownership/content remains with its message').toBe(true);
  }
  for (const q of ['limit=0', 'before=0']) await invalid(s.api, `${endpoint}?${q}`);
  expect(await s.api.get<Row[]>(`${endpoint}?limit=2&before=${foreign}`)).toEqual([]);
  s.api.evidence.fixtureIds = { sessionId, citationCount: citations.length, attachmentCount: attachments.length };
});

register('O05-08', 'default', async s => {
  const compressed = await s.api.raw('/chat/sessions?limit=5', { 'Accept-Encoding': 'br' });
  expect(compressed.status).toBe(200); expect(compressed.headers['content-encoding']).toBe('br');
  let decoded: string; try { decoded = brotliDecompressSync(compressed.body).toString('utf8'); }
  catch { throw new Error('Brotli bytes could not be decompressed once'); }
  const rows = parseJson<Row[]>(decoded); expect(Array.isArray(rows)).toBe(true); expect(rows.length).toBeLessThanOrEqual(5);
  need(rows.length, 'nonempty owned list required to exercise compact/compressed content');
  const plain = await s.api.raw('/chat/sessions?limit=5'); // Raw Node does not add Accept-Encoding.
  expect(plain.status).toBe(200); expect(plain.headers['content-encoding']).toBeUndefined();
  const text = plain.body.toString('utf8'); expect(ids(parseJson<Row[]>(text))).toEqual(ids(rows));
  const compact = text.replace(/"(?:\\.|[^"\\])*"|\s+/g, token => token.startsWith('"') ? token : '');
  expect(text.trim() === compact, 'Compact whitespace outside strings; keep whitespace within values').toBe(true);
  s.api.evidence.compression = { encoding: 'br', compressedBytes: compressed.body.length, plainBytes: plain.body.length };
});

register('O05-09', 'swagger-off', async s => {
  const enabled = await s.client('swagger-on');
  const offArm = s.target; const onArm = s.profile.arms['swagger-on'];
  need(offArm.environmentName === 'Production' && offArm.swaggerEnabled === false, 'confirm Production Swagger disabled arm');
  need(onArm.swaggerEnabled === true && onArm.logFile && fs.existsSync(onArm.logFile), 'confirm enabled arm with timestamped startup log');
  expect(onArm.baseURL).not.toBe(offArm.baseURL);
  expect(/Swagger\/OpenAPI endpoints enabled/i.test(fs.readFileSync(onArm.logFile, 'utf8'))).toBe(true);
  for (const endpoint of ['/swagger', '/swagger/v1/swagger.json']) {
    expect((await s.api.response('get', endpoint)).status()).toBe(404);
    const response = await enabled.response('get', endpoint); expect(response.status()).toBe(200);
    expect(new URL(response.url()).origin).toBe(new URL(enabled.arm.baseURL).origin);
    if (endpoint.endsWith('.json')) {
      const schema = parseJson<Row>(await response.text()); expect(Boolean(schema.openapi ?? schema.swagger) && typeof schema.paths === 'object').toBe(true);
    } else expect(response.headers()['content-type']).toContain('text/html');
  }
});

register('O05-19', 'hops', async s => {
  need(s.target.isolated && s.target.hops === 3 && s.target.rerankerTelemetry && s.target.logFile && fs.existsSync(s.target.logFile),
    'fresh isolated Hops=3/RerankerTelemetry server and current log required');
  const block = s.source.blocks.find(b => b.language === 'cypher')!;
  const scopedQuery = block.text.replace('RETURN d.source', `AND ${ACCESS}\nRETURN d.source`);
  const rows = await graph().read(scopedQuery, scoped(s.identity));
  need(rows.length, 'normal-ingest accessible embedded Chunk with two NEXT edges is missing');
  const chosen = rows[0];
  const warning = 'Retrieval:Hops is 3 but neighbor expansion is capped at 2 hops';
  const warnings = () => fs.readFileSync(s.target.logFile!, 'utf8').split(warning).length - 1;
  need(warnings() <= 1, 'fresh process log required; old repeated hop warning history cannot prove once-only behavior');
  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await s.api.response('post', '/bench/rerank', { query: chosen.seedText, limit: 10, sources: [chosen.source] }, 120_000);
    need(![401, 403, 404].includes(response.status()), 'RetrievalAdmin/telemetry feature gate unavailable');
    expect(response.status()).toBe(200);
    const body = parseJson<Row>(await response.text());
    expect(Number.isInteger(body.chunks) && body.chunks > 0, 'Expansion needs returned chunks').toBe(true);
    expect(Number.isInteger(body.dataItems) && body.dataItems >= 0 && Number.isFinite(body.elapsedMs) && body.elapsedMs >= 0).toBe(true);
    await expect.poll(warnings, { timeout: 5000, message: 'Hop warning emitted exactly once for isolated process' }).toBe(1);
    s.api.evidence.bench ??= []; s.api.evidence.bench.push({ attempt, chunks: body.chunks, dataItems: body.dataItems, elapsedMs: body.elapsedMs });
  }
  s.api.evidence.fixtureIds = { source: chosen.source, instanceId: chosen.instanceId };
});

register('O05-20', 'unified', async s => {
  need(s.target.unifiedAgentEnabled && s.fixture.controlPhrase, 'indexed QA30-INGEST.txt and unified profile required');
  const first = await s.ask(0); expect(first.answer.includes(s.fixture.controlPhrase)).toBe(true);
  const d = first.diagnostic as Row | undefined;
  need(d?.clockAlignmentConfirmed && Number.isFinite(d.serverToClientOffsetMs) && d.categorizerCompletedAtUtc,
    'timestamped classifier completion and client/server clock alignment are required');
  const statuses = first.events.filter(e => e.type === 'status' && /search|look(?:ing)?\s*up|retriev/i.test(e.data));
  expect(statuses.length, 'Search progress event required').toBeGreaterThan(0);
  expect(Date.parse(statuses[0].receivedAtUtc) < Date.parse(d.categorizerCompletedAtUtc) + d.serverToClientOffsetMs,
    'Search status must arrive before classifier completion').toBe(true);
  const second = await s.ask(1); expect(/\b4\b/.test(second.answer)).toBe(true);
  need(second.log.routing?.categorizerResult?.toLowerCase() === 'direct' || second.log.responseSource === 'direct', 'second prompt did not prove Direct route');
  const token = second.events.findIndex(e => e.type === 'message' && e.data !== '[DONE]' && typeof parseJson<Row>(e.data).token === 'string');
  expect(token).toBeGreaterThanOrEqual(0);
  expect(second.events.slice(token + 1).some(e => e.type === 'status' && /search|look(?:ing)?\s*up|retriev/i.test(e.data)),
    'Cancelled search cannot emit late status after Direct text').toBe(false);
});

register('O05-22', 'faults', async s => controlled(s, async driver => {
  need(s.fixture.userAlias && s.fixture.userAlias !== 'A', 'dedicated deactivation identity; never disable ordinary admin');
  for (let i = 0; i < 3; i++) expect((await s.api.response('get', '/chat/sessions?limit=2')).status()).toBe(200);
  const change = await observation(s, driver, 'deactivate');
  expect(change.userEntityId === s.identity.userEntityId).toBe(true);
  expect(['disabled', 'inactive']).toContain(change.status);
  expect([401, 403]).toContain((await s.api.response('get', '/chat/sessions?limit=2')).status());
}), true);

register('O05-80', 'faults', async s => controlled(s, async driver => {
  need(JSON.stringify(s.fixture.retryDefaults) === '[7,10,60]', 'confirm LocalApi/AgentHost retry defaults 7/10/60');
  const baseline = ids(await s.api.get<Row[]>('/chat/sessions?limit=2')); need(baseline.length, 'owned session baseline is empty');
  const [response, trace] = await Promise.all([s.api.response('get', '/chat/sessions?limit=2', undefined, 360_000), observation(s, driver, 'short-postgres-restart')]);
  expect(response.status()).toBe(200); expect(ids(parseJson<Row[]>(await response.text()))).toEqual(baseline);
  expect(trace.outageSeconds >= 5 && trace.outageSeconds <= 10 && trace.retryEvents?.length > 0).toBe(true);
  expect(trace.overlapsRequest).toBe(true);
  for (const name of ['zero-retry', 'long-outage']) {
    const client = await s.client(name);
    const [failed, report] = await Promise.all([client.response('get', '/chat/sessions?limit=2', undefined, 360_000), observation(s, driver, name)]);
    expect(failed.status() >= 400).toBe(true);
    if (name === 'zero-retry') expect(report.retryEvents).toEqual([]);
    else expect(report.retryBudgetExhausted).toBe(true);
    await observation(s, driver, `recover-${name}`);
    expect((await client.response('get', '/chat/sessions?limit=2')).status()).toBe(200);
  }
}), true);

register('O05-81', 'faults', async s => controlled(s, async driver => {
  const sessionId = await s.api.newSession(); s.fixture.runtimeSessionId = sessionId;
  await observation(s, driver, 'arm-finished-answer-save');
  const first = await s.ask(0, sessionId); expect(first.answer.trim()).toBe('QA-OCT05 database retry check.');
  const trace = await observation(s, driver, 'finished-save-report');
  expect(trace.phase).toBe('finished-answer-save'); expect(trace.wholeUnitRetries).toBeGreaterThan(0);
  const initial = await s.api.get<Row[]>(`/chat/sessions/${sessionId}/messages`);
  expect(initial.filter(r => r.role === 'user').length).toBe(1); expect(initial.filter(r => r.role === 'assistant' && r.status?.toLowerCase() === 'complete').length).toBe(1);
  await observation(s, driver, 'arm-regenerate-preparation');
  const retry = await s.ask(0, sessionId, { retryLatest: true }); expect(retry.answer.trim()).toBe('QA-OCT05 database retry check.');
  const regeneration = await observation(s, driver, 'regenerate-report');
  expect(regeneration.phase).toBe('regenerate-preparation'); expect(regeneration.wholeUnitRetries).toBeGreaterThan(0);
  expect(regeneration.nestedTransactionErrors).toBe(0); expect(regeneration.partialCleanup).toBe(false);
  const after = await s.api.get<Row[]>(`/chat/sessions/${sessionId}/messages`);
  expect(after.filter(r => r.role === 'user').length).toBe(1);
  expect(new Set(ids(after)).size).toBe(after.length);
  const oracle = await postgres().caseQuery(s.source, 'PostgreSQL own session messages', s.identity, s.fixture, sessionId);
  expect(oracle.filter(r => r.role === 'user').length).toBe(1);
}), true);

register('O05-82', 'rls', async s => controlled(s, async driver => {
  need(s.target.smallPoolConfirmed && ['direct', 'session'].includes(s.target.poolerMode ?? ''), 'confirmed safe direct/session DB and small pool required');
  const b = await s.client('rls', 'B');
  const repository = await db(s);
  const expectedA = await repository.sessions(s.identity.userEntityId, false);
  const expectedB = await repository.sessions(b.identity.userEntityId, false);
  need(expectedA.length && expectedB.length, 'A/B each need their own active history');
  const ownA = expectedA[0].id; const ownB = expectedB[0].id;
  const messagesA = await repository.messages(ownA, s.identity.userEntityId);
  const messagesB = await repository.messages(ownB, b.identity.userEntityId);
  need(messagesA.length && messagesB.length, 'both RLS fixture conversations must contain messages');
  const read = async (client: O05Api, expected: Row[], sessionId: string, messages: Row[]) => {
    expect(ids(await client.get<Row[]>('/chat/sessions'))).toEqual(expected.map(r => r.id));
    expect(ids(await client.get<Row[]>(`/chat/sessions/${sessionId}/messages`))).toEqual(messages.map(r => r.id));
  };
  for (let i = 0; i < 10; i++) {
    await read(s.api, expectedA, ownA, messagesA); await read(b, expectedB, ownB, messagesB);
    await Promise.all([read(s.api, expectedA, ownA, messagesA), read(b, expectedB, ownB, messagesB)]);
  }
  for (const [client, foreign] of [[s.api, ownB], [b, ownA]] as const) {
    for (const endpoint of [`/chat/sessions/${foreign}`, `/chat/sessions/${foreign}/messages`]) {
      const response = await client.response('get', endpoint);
      if (response.status() === 200) expect(parseJson<unknown>(await response.text()), 'Foreign history must expose no content').toEqual([]);
      else expect([401, 403, 404]).toContain(response.status());
    }
  }
  const trace = await observation(s, driver, 'pooled-api-connection-report');
  expect(trace.connections.some((c: Row) => c.userAliases.includes('A') && c.userAliases.includes('B')), 'Real physical connection reused across identities').toBe(true);
  companion(s, 'O05-82');
}), true);
