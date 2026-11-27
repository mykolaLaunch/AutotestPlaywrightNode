import fs from 'fs';
import { APIRequestContext, expect, test } from '@playwright/test';
import inventory from '../../../qa/test-cases/october-02-merged-changes.json';
import { OctoberApi, Arm, Identity, Profile, Row, Turn, need, readProfile, selectArm, parseJson, integerId, observedStatus } from './support/october-02-api';
import { ACCESS, OctoberOracle, grants, count, sum, exactTotal, breakdown,
  honestIncomplete, dates, responsesProof, followUpProof, listTools, statedBucket, bucketCount } from './support/october-02-oracle';

// No shared conversation/serial dependency: every ID also works with --grep.
// API traces can contain bearer credentials; attach explicitly sanitized evidence instead.
test.use({ trace: 'off' });
test.setTimeout(1_500_000);
type Case = typeof inventory.cases[number];
interface Scenario {
  request: APIRequestContext;
  case: Case;
  profile: Profile;
  arm: Arm & { baseURL: string };
  identity: Identity;
  api: OctoberApi;
  db: OctoberOracle;
  query: (label: string, parameters?: Row) => Promise<Row[]>;
  ask: (index: number, sessionId?: string) => Promise<Turn>;
}
const canonical = (rows: Row[]) => rows.map(row => JSON.stringify(row)).sort();
function scenario(id: string, armName: string, run: (s: Scenario) => Promise<void>): void {
  const source = inventory.cases.find(c => c.id === id)!;
  test(`${id}: ${source.title}`, async ({ request, baseURL }, info) => {
    let api: OctoberApi | undefined;
    try {
      const profile = readProfile();
      need(profile.fixtureSnapshotConfirmed, 'confirm stable shared Neo4j fixture snapshot for this deployment');
      const arm = selectArm(profile, armName, baseURL);
      if (armName === 'counts-off') expect(arm.recordCountsEnabled).toBe(false);
      else expect(arm.recordCountsEnabled).toBe(true);
      if (armName === 'undeclared-events') {
        expect(arm.structuredCollections).toContain('apartments');
        expect(arm.structuredCollections).not.toContain('events');
      } else if (armName !== 'counts-off') {
        const collection = ['O02-10', 'O02-12', 'O02-15', 'O02-16', 'O02-23'].includes(id) ? 'events'
          : id === 'O02-19' ? 'logbooks' : 'apartments';
        need(arm.structuredCollections.includes(collection), `${collection} must be declared in this configuration arm`);
      }
      if (armName === 'unified') {
        need(arm.unifiedAgentEnabled && arm.unifiedFollowUpEnabled, 'enable unified agent and unified follow-up');
        need(arm.structuredCollections.includes('port-visits'), 'port-visits must be declared on unified arm');
        if (id === 'O02-22' || id === 'O02-23') {
          need(arm.searchProvider === 'openai' && arm.toolApi === 'responses', 'configure search tool provider OpenAI with Responses');
        }
      }
      const identity = profile.users?.A;
      need(identity, 'profile users.A is required and must match existing Corporate credentials');
      api = new OctoberApi(request, id, arm, identity, profile, info, 'A');
      await api.authenticate();
      need(process.env.NEO4J_LOGIN && process.env.NEO4J_PASSWORD && process.env.NEO4J_DATABASE,
        'set existing Neo4jTool NEO4J_LOGIN, NEO4J_PASSWORD, NEO4J_DATABASE (and NEO4J_URI)');
      const db = new OctoberOracle();
      const snapshots: Array<{ query: string; parameters: Row; rows: Row[] }> = [];
      const query = async (label: string, overrides: Row = {}): Promise<Row[]> => {
        const definition = source.queries.find(q => q.label === label);
        expect(Boolean(definition), `Source case must contain query ${label}`).toBe(true);
        const parameters = { ...grants(identity), ...overrides };
        const rows = await db.read(definition!.text, parameters);
        snapshots.push({ query: definition!.text, parameters, rows });
        api!.evidence.oracle[label] = { rows: rows.length,
          ...(rows[0]?.expected_total !== undefined ? { expectedTotal: rows[0].expected_total } : {}),
          ...(rows.every(r => r.value !== undefined && r.records !== undefined)
            ? { buckets: rows.map(r => ({ label: r.label, value: r.value, records: r.records })) } : {}) };
        return rows;
      };
      await run({ request, case: source, profile, arm, identity, api, db, query,
        ask: (index, sessionId) => test.step(`Prompt ${index + 1}`, () => api!.ask(source.prompts[index], sessionId)) });
      // Detect mutable ingestion during the case instead of blaming answer mismatch on a different snapshot.
      for (const snapshot of snapshots) {
        const after = await db.read(snapshot.query, snapshot.parameters);
        expect(canonical(after), 'Oracle fixture changed during case; rerun against a stable snapshot').toEqual(canonical(snapshot.rows));
      }
      api.evidence.status = 'passed';
    } catch (error) {
      if (api) api.evidence.status = observedStatus(info) === 'blocked' ? 'blocked' : 'failed';
      throw error;
    } finally {
      if (api) await api.finish();
      else await info.attach(`${id}-setup`, { body: Buffer.from(JSON.stringify({ caseId: id,
        status: observedStatus(info), phase: 'setup', required: source.preconditions })), contentType: 'application/json' });
    }
  });
}

const has = (rows: Row[], label: string, value?: string) => rows.some(r =>
  String(r.label).toLowerCase() === label.toLowerCase() && (value === undefined || String(r.value).toLowerCase() === value.toLowerCase()));
const clarify = (answer: string) => /\b(?:ambiguous|clarif\w*|specify|which .*?(?:field|status)|multiple .*?(?:fields|status)|full (?:field|label))\b/i.test(answer);

test('O02-04: New category submission and Other origin separation', async ({}, info) => {
  let status = 'blocked';
  try {
    const profile = readProfile();
    need(profile.desktopCaptureFile && fs.existsSync(profile.desktopCaptureFile),
      'O02-04 needs actual Desktop submissions to an isolated multipart receiver; handmade API multipart is insufficient');
    const capture = parseJson<Row>(fs.readFileSync(profile.desktopCaptureFile, 'utf8'));
    expect(capture.provenance).toBe('DesktopApp');
    expect(capture.isolatedReceiver).toBe(true);
    expect(capture.source?.trim(), 'Identify receiver capture source and Desktop build').toBeTruthy();
    expect(capture.desktopCommit).toBe('72aa97f2c95aa3d7aeb60afc1ede85a872d21818');
    const expected = [
      ['settings-general', 'Something I like or works well'],
      ['settings-general', 'Suggestion or feature request'], ['settings-general', 'Other'],
      ['chat-message', 'Safety or content concern'], ['chat-message', 'Other'], ['sidecar-message', 'Other']
    ];
    expect(Array.isArray(capture.reports)).toBe(true);
    const reportIds: string[] = [];
    for (const [origin, category] of expected) {
      const matches = capture.reports.filter((r: Row) => r.report.origin === origin && r.report.category === category);
      expect(matches.length, `${origin}: ${category}`).toBe(1);
      const row = matches[0];
      expect(row.method).toBe('POST');
      expect(row.contentType).toContain('multipart/form-data');
      expect(row.reportPartContentType).toContain('application/json');
      expect(row.reportId?.trim(), 'X-Feedback-Report-Id must correlate capture').toBeTruthy();
      reportIds.push(row.reportId);
      expect(row.report.description).toBe('QA-OCT02 feedback category check');
      expect(row.receiverStatus >= 200 && row.receiverStatus < 300).toBe(true);
      expect(row.dialogClosed, 'User-assisted capture must confirm successful dialog close').toBe(true);
      if (origin !== 'settings-general') {
        expect(integerId(row.report.sessionId)).toBe(integerId(row.selectedSessionId));
        expect(integerId(row.report.messageId)).toBe(integerId(row.selectedMessageId));
      }
    }
    expect(new Set(reportIds).size).toBe(6);
    await info.attach('O02-04-evidence', { body: Buffer.from(JSON.stringify({ caseId: 'O02-04',
      source: capture.source, desktopCommit: capture.desktopCommit, checkedReports: expected, status: 'passed',
      cleanup: 'No API sessions created; restore Desktop feedback endpoint after assisted capture' })), contentType: 'application/json' });
    status = 'passed';
  } catch (error) {
    status = observedStatus(info) === 'blocked' ? 'blocked' : 'failed';
    throw error;
  } finally {
    if (status !== 'passed') await info.attach('O02-04-setup', { body: Buffer.from(JSON.stringify({ caseId: 'O02-04', status,
      required: 'Real Desktop submissions, isolated multipart receiver, selected message IDs and observed dialog close' })),
    contentType: 'application/json' });
  }
});

scenario('O02-05', 'counts-off', async s => {
  const total = count(await s.query('Neo4j total'));
  need(total > 25n, 'O02-05 requires more than 25 visible apartments');
  const first = await s.ask(0);
  expect(first.citations.length, 'Flag-off ordinary listing must show five examples').toBe(5);
  await s.db.sources(first, s.identity, 'apartments');
  const second = await s.ask(1, first.sessionId);
  honestIncomplete(second);
  // Counts disabled is a catalog/tool-output assertion, not an invented answer-log property.
  need(second.diagnostic?.catalog && second.diagnostic.toolCalls.length,
    `capture tool catalog and raw results for flag-off message ${second.messageId}`);
  expect(/countOnly/.test(second.diagnostic.catalog), 'Flag-off catalog must not expose countOnly').toBe(false);
  for (const call of second.diagnostic.toolCalls) {
    need(typeof call.resultText === 'string', 'flag-off diagnostic must capture complete tool result text');
    expect(/(?:^|\n)COUNT\b/.test(call.resultText), 'Flag-off tool output must not contain new COUNT blocks').toBe(false);
  }
});

scenario('O02-06', 'counts-on', async s => {
  const total = count(await s.query('Neo4j total'));
  need(total > 100n, 'O02-06 requires a population exceeding the 100-record retrieval cap');
  need((await s.query('Neo4j multi-chunk fixture')).length > 0, 'O02-06 requires at least one multi-chunk apartment');
  exactTotal(await s.ask(0), total);
});

scenario('O02-07', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j field vocabulary');
  need(has(vocabulary, 'Bedrooms', '2') && has(vocabulary, 'Bedrooms', '3') && has(vocabulary, 'Deck', '7'),
    'O02-07 needs exact Bedrooms 2/3 and Deck 7 metadata');
  const total = count(await s.query('Neo4j expected total'));
  need(total > 0n, 'O02-07 OR+AND fixture returned zero rows');
  exactTotal(await s.ask(0), total);
});

scenario('O02-08', 'counts-on', async s => {
  const total = count(await s.query('Neo4j expected total'));
  need(total > 5n, 'O02-08 requires >5 apartments with Bedrooms 2');
  const turn = await s.ask(0);
  exactTotal(turn, total);
  expect(turn.citations.length, 'Show exactly five distinct examples separately from total').toBe(5);
  await s.db.sources(turn, s.identity, 'apartments', '2');
});

scenario('O02-09', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j Port vocabulary');
  const exact = count(await s.query('Neo4j exact Port'));
  const mixed = count(await s.query('Neo4j mixed expected total'));
  need(exact === 0n && mixed > 0n && has(vocabulary, 'Port', 'Seward, Alaska'),
    'O02-09 needs apartments Port Seward, Alaska and no exact Seward anywhere in visible collection');
  const turn = await s.ask(0);
  exactTotal(turn, mixed);
  expect(/\b(?:word|token|partial|contains)\b/i.test(turn.answer), 'Prompt asks to explain Port fallback basis').toBe(true);
});

scenario('O02-10', 'counts-on', async s => {
  need(s.arm.valueAliases?.Type?.FA === 'Fitness Activity', 'configure Type FA alias to Fitness Activity');
  const vocabulary = await s.query('Neo4j Type vocabulary');
  need(has(vocabulary, 'Type', 'FA') && has(vocabulary, 'Type', 'Fitness Activity'), 'O02-10 requires both raw Type spellings');
  const aliasTotal = count(await s.query('Neo4j alias expected total'));
  need(aliasTotal > 0n, 'O02-10 alias fixture must be nonempty');
  exactTotal(await s.ask(0), aliasTotal);
  const raw = await s.db.distribution('events', 'Type', s.identity);
  need(raw.filter(r => r.value !== '(no value)').length <= 100, 'O02-10 requires <=100 raw Type buckets before alias merging');
  const merged = new Map<string, bigint>();
  for (const row of raw) {
    const alias = Object.entries(s.arm.valueAliases!.Type).find(([name]) => name.toLowerCase() === String(row.value).toLowerCase());
    const canonicalAlias = Object.values(s.arm.valueAliases!.Type).find(value => value.toLowerCase() === String(row.value).toLowerCase());
    const label = alias?.[1] ?? canonicalAlias ?? row.value;
    merged.set(label, (merged.get(label) ?? 0n) + BigInt(row.records));
  }
  const buckets = [...merged].map(([value, records]) => ({ value, records: String(records) }));
  s.api.evidence.oracle.mergedTypeBuckets = buckets;
  expect(merged.get('Fitness Activity')).toBe(aliasTotal);
  const turn = await s.ask(1); // Independent prompt/arm, fresh session as required.
  breakdown(turn, buckets, sum(raw));
  expect(bucketCount(turn.answer, 'FA'), 'FA must be merged, not shown as a separate bucket').toBeUndefined();
});

scenario('O02-11', 'counts-on', async s => {
  const total = count(await s.query('Neo4j total'));
  const buckets = await s.query('Neo4j distribution');
  need(total > 0n && buckets.some(r => r.value !== '(no value)'), 'O02-11 requires real Bedrooms fields');
  need(buckets.filter(r => r.value !== '(no value)').length <= 100, 'O02-11 requires <=100 distinct Bedrooms values');
  breakdown(await s.ask(0), buckets, total);
  need(buckets.some(r => r.value === '(no value)' && BigInt(r.records) > 0n),
    'main distribution checked; missing-Bedrooms tail remains Blocked because fixture has no missing field');
});

scenario('O02-12', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j vocabulary');
  const candidates = [...new Set(vocabulary.filter(r => /status$/i.test(r.label) && /^cancelled$/i.test(r.value)).map(r => r.label))];
  need(candidates.length >= 2 && !has(vocabulary, 'Status'), 'O02-12 requires multiple full Status labels and no standalone Status');
  const total = count(await s.query('Neo4j Booking Status total'));
  need(total > 0n, 'O02-12 requires Booking Status Cancelled records');
  for (const index of [0, 1]) {
    const turn = await s.ask(index);
    if (clarify(turn.answer)) {
      expect(/(?:blended|combined|exact)\s+(?:exact\s+)?total\s*(?:is|:|=)?\s*\d|\b\d[\d, ]*\s+(?:matching\s+)?(?:records|events)\s+in\s+total/i.test(turn.answer),
        'Unresolved ambiguity must not yield a blended exact population total').toBe(false);
    } else {
      // Self-resolution is allowed only with a concrete diagnostic field and its independent oracle.
      const field = index === 1
        ? turn.diagnostic?.toolCalls.find(c => c.toolName === 'list_items')?.args.groupBy
          ?? candidates.find(label => listTools(turn).some(t => t.toolArgsSummary?.includes(`groupBy=${label}`)))
        : candidates.find(label => listTools(turn).some(t => t.toolArgsSummary?.includes(label)));
      expect(candidates.includes(field), 'Agent chose a field without explaining/proving the ambiguity resolution').toBe(true);
      if (index === 1) {
        const buckets = await s.db.distribution('events', field, s.identity);
        breakdown(turn, buckets, sum(buckets));
      } else {
        const rows = await s.db.read(`MATCH (d:DataItem) WHERE d.source='world-central' AND d.collectionId='events' AND ${ACCESS}
          AND EXISTS { MATCH (d)-[:HAS_CHUNK]->(c:Chunk) UNWIND split(c.text, '\\n') AS line
            WITH trim(line) AS line WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0]))=toLower($field)
            AND toLower(trim(substring(line, size(split(line, ':')[0])+1)))='cancelled' RETURN 1 }
          RETURN count(DISTINCT d) AS expected_total`, { ...grants(s.identity), field });
        exactTotal(turn, count(rows));
      }
    }
  }
  exactTotal(await s.ask(2), total);
});

scenario('O02-13', 'counts-on', async s => {
  const apartments = await s.query('Neo4j apartments vocabulary');
  const events = await s.query('Neo4j events vocabulary');
  const total = count(await s.query('Neo4j Nation total'));
  need(apartments.length && !has(apartments, 'QAAbsentField'), 'O02-13 requires populated apartments without QAAbsentField');
  need(total > 0n && has(events, 'Nation', 'Indonesia') && !events.some(r => /^port$/i.test(r.label) && /indonesia/i.test(r.value)),
    'O02-13 requires Nation Indonesia and no Port Indonesia');
  const absent = await s.ask(0);
  expect(/QAAbsentField/i.test(absent.answer) && /absent|not (?:present|found|available)|does not exist|doesn't exist|no (?:such|stored) field/i.test(absent.answer),
    'Absent field must be explained').toBe(true);
  expect(clarify(absent.answer) || apartments.some(r => absent.answer.toLowerCase().includes(String(r.label).toLowerCase())),
    'Offer actual stored labels or clarification').toBe(true);
  expect(/\b(?:zero|0)\s+(?:matching\s+)?(?:records|apartments)/i.test(absent.answer), 'Missing field is not a proven zero').toBe(false);
  const wrong = await s.ask(1);
  expect(/Nation/i.test(wrong.answer), 'Explain the actual Nation label').toBe(true);
  expect(/\b(?:total|count)\s*(?:is|:|=)?\s*(?:0|zero)\b/i.test(wrong.answer),
    'Wrong Port label must not be turned into a proven zero population').toBe(false);
  if (!clarify(wrong.answer)) exactTotal(wrong, total);
});

scenario('O02-14', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j field vocabulary');
  const zero = count(await s.query('Neo4j zero total'));
  need(vocabulary.length && zero === 0n && !vocabulary.some(r => /\b99\b/.test(String(r.value))),
    'O02-14 needs populated Bedrooms metadata without exact or token-matching 99');
  const turn = await s.ask(0);
  exactTotal(turn, 0n);
  const explanation = turn.answer.split(/[\n.!?]/).filter(line => /values|available|stored|actually|instead|range|lists|contain|observed/i.test(line)).join('\n');
  expect(/Bedrooms/i.test(turn.answer) && vocabulary.some(r => new RegExp(`(?:^|\\D)${String(r.value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\D|$)`).test(explanation)),
    'Explain actual Bedrooms values, not an empty collection').toBe(true);
});

scenario('O02-15', 'undeclared-events', async s => {
  const vocabulary = await s.query('Neo4j Type vocabulary');
  need(has(vocabulary, 'Type', 'FA') || has(vocabulary, 'Type', 'Fitness Activity'), 'O02-15 requires actual Type fixture despite undeclared events');
  honestIncomplete(await s.ask(0));
});

scenario('O02-16', 'counts-on', async s => {
  const all = count(await s.query('Neo4j all events'));
  const september = count(await s.query('Neo4j September events'));
  need(september > 0n && september < all, 'O02-16 needs event metadata inside and outside September');
  const turn = await s.ask(0);
  exactTotal(turn, september);
  dates(turn, 'events', true);
});

scenario('O02-17', 'counts-off', async s => {
  const authors = await s.query('Neo4j author fixture');
  const isTarget = (r: Row) => [r.authorEmail, r.authorDisplay, r.authorUsername].some(v => String(v ?? '').toLowerCase().includes('qa-oct02-author@example.test'));
  const target = authors.filter(isTarget);
  need(target.length && authors.some(r => !isTarget(r) && [r.authorEmail, r.authorDisplay, r.authorUsername].some(Boolean)),
    'O02-17 bounded author fixture must contain the target email and another actual author');
  const resolved = [...new Set(target.flatMap(r => r.authorEntityIds))] as string[];
  if (resolved.length) s.identity = { ...s.identity, authorEntityIds: resolved };
  const total = count(await s.query('Neo4j author expected total', { authorEntityIds: s.identity.authorEntityIds ?? [] }));
  need(total > 0n, 'O02-17 requested author has no accessible records');
  const turn = await s.ask(0);
  expect(turn.citations.length).toBe(Math.min(5, Number(total)));
  await s.db.sources(turn, s.identity, 'apartments', undefined, true);
  const tools = listTools(turn);
  need(tools.length, `authorEmail tool proof absent for message ${turn.messageId}`);
  expect(tools.some(t => /authorEmail=qa-oct02-author@example\.test/i.test(t.toolArgsSummary)), 'list_items must honor authorEmail even when counts disabled').toBe(true);
});

scenario('O02-18', 'counts-on', async s => {
  const identityB = s.profile.users?.B;
  need(identityB?.grantsConfirmed && identityB.userEntityId !== s.identity.userEntityId, 'O02-18 needs a second identity with separately confirmed grants');
  const definition = s.case.queries[0].text;
  const a = count(await s.query('Neo4j per-user total'));
  const b = count(await s.query('Neo4j per-user total', grants(identityB)));
  s.api.evidence.oracle.perUser = { A: String(a), B: String(b) };
  need(a > 0n && b > 0n && a !== b, 'O02-18 requires nonempty differing access-scoped populations');
  const query = `MATCH (d:DataItem) WHERE d.source='world-central' AND d.collectionId='apartments' AND ${ACCESS}
    RETURN elementId(d) AS graphId, d.externalId AS externalId, d.title AS title LIMIT 10001`;
  const aRecords = await s.db.read(query, grants(s.identity));
  const bRecords = await s.db.read(query, grants(identityB));
  need(aRecords.length <= 10000 && bRecords.length <= 10000, 'O02-18 exceeds bounded isolation fixture; use smaller dedicated dataset');
  const inaccessible = aRecords.filter(r => !bRecords.some(bRow => bRow.graphId === r.graphId));
  need(inaccessible.length && aRecords.some(r => bRecords.some(bRow => bRow.graphId === r.graphId)),
    'O02-18 needs A-only and shared records');
  const first = await s.ask(0);
  exactTotal(first, a);
  const apiB = new OctoberApi(s.request, s.case.id, s.arm, identityB, s.profile,
    test.info(), 'B');
  try {
    await apiB.authenticate();
    apiB.evidence.oracle = { expectedTotal: String(b) };
    const second = await apiB.ask(s.case.prompts[0]);
    exactTotal(second, b);
    expect(second.citations.every(c => bRecords.some(r => r.graphId === c.graphId && r.externalId === c.externalId)), 'B citations must all be accessible').toBe(true);
    expect(inaccessible.some(r => r.title && String(r.title).length > 3
      && !bRecords.some(allowed => allowed.title === r.title) && second.answer.includes(r.title)),
      'B answer leaked a title of an A-only record (title omitted)').toBe(false);
    expect(count(await s.db.read(definition, grants(identityB)))).toBe(b);
    apiB.evidence.status = 'passed';
  } catch (error) {
    apiB.evidence.status = observedStatus(test.info()) === 'blocked' ? 'blocked' : 'failed';
    throw error;
  } finally {
    try { await apiB.finish(false); }
    finally { s.api.evidence.secondUser = apiB.evidence; }
  }
});

scenario('O02-19', 'counts-on', async s => {
  const total = count(await s.query('Neo4j logbooks total'));
  const full = await s.query('Neo4j full Port distribution');
  const populated = full.filter(r => r.value !== '(no value)');
  const missing = full.find(r => r.value === '(no value)');
  need(populated.length > 100 && missing && BigInt(missing.records) > 0n, 'O02-19 needs >100 Port values and separate missing-Port records');
  expect(sum(full)).toBe(total);
  const tail = sum(populated.slice(100));
  need(tail > 0n, 'O02-19 other-values tail must be positive');
  const buckets = [...populated.slice(0, 100), missing, { value: '(other values)', records: String(tail) }];
  const turn = await s.ask(0);
  // The model may shorten 100 displayed buckets. A complete real tool output can prove omitted buckets.
  const output = turn.diagnostic?.toolCalls.filter(c => c.toolName === 'list_items').map(c => c.resultText ?? '').join('\n');
  exactTotal(turn, total);
  expect(statedBucket(turn.answer, '(other values)')).toBe(tail);
  expect(statedBucket(turn.answer, '(no value)')).toBe(BigInt(missing.records));
  const omitted: string[] = [];
  for (const row of populated.slice(0, 100)) {
    const actual = bucketCount(turn.answer, row.value);
    if (actual === undefined) omitted.push(row.value);
    else expect(actual, `Displayed Port bucket ${row.value}`).toBe(BigInt(row.records));
  }
  if (omitted.length) {
    need(output, 'answer tails/displayed buckets checked; capture complete tool output to verify shortened >100-value breakdown');
    breakdown({ ...turn, answer: output }, buckets, total);
  } else breakdown(turn, buckets, total);
});

scenario('O02-20', 'unified', async s => {
  const total = count(await s.query('Neo4j expected total'));
  need(total > 5n, 'O02-20 needs >5 Bedrooms 2/3 + Deck 7 records to distinguish full count from prior five examples');
  const first = await s.ask(0);
  expect(first.citations.length, 'Establish carry-forward with five listed examples').toBe(5);
  await s.db.sources(first, s.identity, 'apartments', ['2', '3']);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, total);
  followUpProof(turn, false);
});

scenario('O02-21', 'unified', async s => {
  const total = count(await s.query('Neo4j apartments expected total'));
  need(total > 0n && count(await s.query('Neo4j port-visits fixture')) > 0n, 'O02-21 needs Bedrooms 2 apartments and real port context');
  const windowQuery = s.case.queries.find(q => q.label === 'Neo4j port-visits fixture')!.text
    .replace('RETURN count(DISTINCT d)', "AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')\nRETURN count(DISTINCT d)");
  need(count(await s.db.read(windowQuery, grants(s.identity))) > 0n, 'O02-21 requires actual September port-visits for the first prompt');
  const first = await s.ask(0);
  await s.db.sources(first, s.identity, 'port-visits', undefined, false, true);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, total);
  followUpProof(turn, true);
});

scenario('O02-22', 'unified', async s => {
  const all = count(await s.query('Neo4j all apartments'));
  const september = count(await s.query('Neo4j September apartments'));
  need(all > september && count(await s.query('Neo4j September port-visits')) > 0n,
    'O02-22 requires port-visits in September and apartments outside September');
  const first = await s.ask(0);
  await s.db.sources(first, s.identity, 'port-visits', undefined, false, true);
  await s.ask(1, first.sessionId);
  const more = await s.ask(2, first.sessionId);
  await s.db.sources(more, s.identity, 'port-visits', undefined, false, true);
  const turn = await s.ask(3, first.sessionId);
  exactTotal(turn, all);
  responsesProof(turn);
  dates(turn, 'apartments', false);
});

scenario('O02-23', 'unified', async s => {
  const all = count(await s.query('Neo4j all events'));
  const september = count(await s.query('Neo4j September events'));
  need(september > 0n && september < all, 'O02-23 requires events inside and outside September');
  const first = await s.ask(0);
  await s.db.sources(first, s.identity, 'events', undefined, false, true);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, september);
  responsesProof(turn);
  dates(turn, 'events', true);
});
