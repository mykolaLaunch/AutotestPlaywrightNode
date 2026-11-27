import { expect } from '@playwright/test';
import { Row, need, observedStatus } from './october-02-api';
import { ACCESS, count, sum, exactTotal, breakdown, honestIncomplete, dates, responsesProof,
  followUpProof, listTools, statedBucket, bucketCount } from './october-02-oracle';
import { O05Api, Scenario, Registration, scoped as grants } from './october-05-runtime';

export const countCases: Record<string, Registration> = {};
const scenario = (id: string, arm: string, handler: (s: Scenario) => Promise<void>) => {
  countCases[id] = { arm, handler };
};
const has = (rows: Row[], label: string, value?: string) => rows.some(r =>
  String(r.label).toLowerCase() === label.toLowerCase() && (value === undefined || String(r.value).toLowerCase() === value.toLowerCase()));
const clarify = (answer: string) => /\b(?:ambiguous|clarif\w*|specify|which .*?(?:field|status)|multiple .*?(?:fields|status)|full (?:field|label))\b/i.test(answer);

scenario('O05-25', 'counts-off', async s => {
  const total = count(await s.query('Neo4j total'));
  need(total > 25n, 'O05-25 requires more than 25 visible apartments');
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

scenario('O05-26', 'counts-on', async s => {
  const total = count(await s.query('Neo4j total'));
  need(total > 25n, 'O05-26 requires a population exceeding the 25-record retrieval cap');
  need((await s.query('Neo4j multi-chunk fixture')).length > 0, 'O05-26 requires at least one multi-chunk apartment');
  exactTotal(await s.ask(0), total);
});

scenario('O05-27', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j field vocabulary');
  need(has(vocabulary, 'Bedrooms', '2') && has(vocabulary, 'Bedrooms', '3') && has(vocabulary, 'Deck', '7'),
    'O05-27 needs exact Bedrooms 2/3 and Deck 7 metadata');
  const total = count(await s.query('Neo4j expected total'));
  need(total > 0n, 'O05-27 OR+AND fixture returned zero rows');
  exactTotal(await s.ask(0), total);
});

scenario('O05-28', 'counts-on', async s => {
  const total = count(await s.query('Neo4j expected total'));
  need(total > 5n, 'O05-28 requires >5 apartments with Bedrooms 2');
  const turn = await s.ask(0);
  exactTotal(turn, total);
  expect(turn.citations.length, 'Show exactly five distinct examples separately from total').toBe(5);
  await s.db.sources(turn, s.identity, 'apartments', '2');
});

scenario('O05-29', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j Port vocabulary');
  const exact = count(await s.query('Neo4j exact Port'));
  const mixed = count(await s.query('Neo4j mixed expected total'));
  need(exact === 0n && mixed > 0n && has(vocabulary, 'Port', 'Seward, Alaska'),
    'O05-29 needs apartments Port Seward, Alaska and no exact Seward anywhere in visible collection');
  const turn = await s.ask(0);
  exactTotal(turn, mixed);
  expect(/\b(?:word|token|partial|contains)\b/i.test(turn.answer), 'Prompt asks to explain Port fallback basis').toBe(true);
});

scenario('O05-30', 'counts-on', async s => {
  need(s.target.valueAliases?.Type?.FA === 'Fitness Activity', 'configure Type FA alias to Fitness Activity');
  const vocabulary = await s.query('Neo4j Type vocabulary');
  need(has(vocabulary, 'Type', 'FA') && has(vocabulary, 'Type', 'Fitness Activity'), 'O05-30 requires both raw Type spellings');
  const aliasTotal = count(await s.query('Neo4j alias expected total'));
  need(aliasTotal > 0n, 'O05-30 alias fixture must be nonempty');
  exactTotal(await s.ask(0), aliasTotal);
  const raw = await s.db.distribution('events', 'Type', s.identity);
  need(raw.filter(r => r.value !== '(no value)').length <= 100, 'O05-30 requires <=100 raw Type buckets before alias merging');
  const merged = new Map<string, bigint>();
  for (const row of raw) {
    const alias = Object.entries(s.target.valueAliases!.Type).find(([name]) => name.toLowerCase() === String(row.value).toLowerCase());
    const canonicalAlias = Object.values(s.target.valueAliases!.Type).find(value => value.toLowerCase() === String(row.value).toLowerCase());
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

scenario('O05-31', 'counts-on', async s => {
  const total = count(await s.query('Neo4j total'));
  const buckets = await s.query('Neo4j distribution');
  need(total > 0n && buckets.some(r => r.value !== '(no value)'), 'O05-31 requires real Bedrooms fields');
  need(buckets.filter(r => r.value !== '(no value)').length <= 100, 'O05-31 requires <=100 distinct Bedrooms values');
  breakdown(await s.ask(0), buckets, total);
  need(buckets.some(r => r.value === '(no value)' && BigInt(r.records) > 0n),
    'main distribution checked; missing-Bedrooms tail remains Blocked because fixture has no missing field');
});

scenario('O05-32', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j vocabulary');
  const candidates = [...new Set(vocabulary.filter(r => /status$/i.test(r.label) && /^cancelled$/i.test(r.value)).map(r => r.label))];
  need(candidates.length >= 2 && !has(vocabulary, 'Status'), 'O05-32 requires multiple full Status labels and no standalone Status');
  const total = count(await s.query('Neo4j Booking Status total'));
  need(total > 0n, 'O05-32 requires Booking Status Cancelled records');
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

scenario('O05-33', 'counts-on', async s => {
  const apartments = await s.query('Neo4j apartments vocabulary');
  const events = await s.query('Neo4j events vocabulary');
  const total = count(await s.query('Neo4j Nation total'));
  need(apartments.length && !has(apartments, 'QAAbsentField'), 'O05-33 requires populated apartments without QAAbsentField');
  need(total > 0n && has(events, 'Nation', 'Indonesia') && !events.some(r => /^port$/i.test(r.label) && /indonesia/i.test(r.value)),
    'O05-33 requires Nation Indonesia and no Port Indonesia');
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

scenario('O05-34', 'counts-on', async s => {
  const vocabulary = await s.query('Neo4j field vocabulary');
  const zero = count(await s.query('Neo4j zero total'));
  need(vocabulary.length && zero === 0n && !vocabulary.some(r => /\b99\b/.test(String(r.value))),
    'O05-34 needs populated Bedrooms metadata without exact or token-matching 99');
  const turn = await s.ask(0);
  exactTotal(turn, 0n);
  const explanation = turn.answer.split(/[\n.!?]/).filter(line => /values|available|stored|actually|instead|range|lists|contain|observed/i.test(line)).join('\n');
  expect(/Bedrooms/i.test(turn.answer) && vocabulary.some(r => new RegExp(`(?:^|\\D)${String(r.value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\D|$)`).test(explanation)),
    'Explain actual Bedrooms values, not an empty collection').toBe(true);
});

scenario('O05-35', 'undeclared-events', async s => {
  const vocabulary = await s.query('Neo4j Type vocabulary');
  need(has(vocabulary, 'Type', 'FA') || has(vocabulary, 'Type', 'Fitness Activity'), 'O05-35 requires actual Type fixture despite undeclared events');
  honestIncomplete(await s.ask(0));
});

scenario('O05-36', 'counts-on', async s => {
  const all = count(await s.query('Neo4j all events'));
  const september = count(await s.query('Neo4j September events'));
  need(september > 0n && september < all, 'O05-36 needs event metadata inside and outside September');
  const turn = await s.ask(0);
  exactTotal(turn, september);
  dates(turn, 'events', true);
});

scenario('O05-37', 'counts-off', async s => {
  const authors = await s.query('Neo4j author fixture');
  const isTarget = (r: Row) => [r.authorEmail, r.authorDisplay, r.authorUsername].some(v => String(v ?? '').toLowerCase().includes('qa-oct05-author@example.test'));
  const target = authors.filter(isTarget);
  need(target.length && authors.some(r => !isTarget(r) && [r.authorEmail, r.authorDisplay, r.authorUsername].some(Boolean)),
    'O05-37 bounded author fixture must contain the target email and another actual author');
  const resolved = [...new Set(target.flatMap(r => r.authorEntityIds))] as string[];
  if (resolved.length) s.identity = { ...s.identity, authorEntityIds: resolved };
  const total = count(await s.query('Neo4j author expected total', { authorEntityIds: s.identity.authorEntityIds ?? [] }));
  need(total > 0n, 'O05-37 requested author has no accessible records');
  const turn = await s.ask(0);
  expect(turn.citations.length).toBe(Math.min(5, Number(total)));
  await s.db.sources(turn, s.identity, 'apartments', undefined, true, false, 'qa-oct05-author@example.test');
  const tools = listTools(turn);
  need(tools.length, `authorEmail tool proof absent for message ${turn.messageId}`);
  expect(tools.some(t => /authorEmail=qa-oct05-author@example\.test/i.test(t.toolArgsSummary)), 'list_items must honor authorEmail even when counts disabled').toBe(true);
});

scenario('O05-38', 'counts-on', async s => {
  const identityB = s.profile.users?.B;
  need(identityB?.grantsConfirmed && identityB.userEntityId !== s.identity.userEntityId, 'O05-38 needs a second identity with separately confirmed grants');
  const definition = s.source.blocks.find(q => q.label === 'Neo4j per-user total:')!.text;
  const a = count(await s.query('Neo4j per-user total'));
  const b = count(await s.query('Neo4j per-user total', grants(identityB)));
  s.api.evidence.oracle.perUser = { A: String(a), B: String(b) };
  need(a > 0n && b > 0n && a !== b, 'O05-38 requires nonempty differing access-scoped populations');
  const query = `MATCH (d:DataItem) WHERE d.source='world-central' AND d.collectionId='apartments' AND ${ACCESS}
    RETURN elementId(d) AS graphId, d.externalId AS externalId, d.title AS title LIMIT 10001`;
  const aRecords = await s.db.read(query, grants(s.identity));
  const bRecords = await s.db.read(query, grants(identityB));
  need(aRecords.length <= 10000 && bRecords.length <= 10000, 'O05-38 exceeds bounded isolation fixture; use smaller dedicated dataset');
  const inaccessible = aRecords.filter(r => !bRecords.some(bRow => bRow.graphId === r.graphId));
  need(inaccessible.length && aRecords.some(r => bRecords.some(bRow => bRow.graphId === r.graphId)),
    'O05-38 needs A-only and shared records');
  const first = await s.ask(0);
  exactTotal(first, a);
  const apiB = new O05Api(s.request, s.source.id, s.target, identityB, s.profile,
    s.info, 'B', s.api.ignoreTLS);
  apiB.evidence.profileArm = s.api.evidence.profileArm;
  try {
    await apiB.authenticate();
    apiB.evidence.oracle = { expectedTotal: String(b) };
    const second = await apiB.ask(s.source.prompts[0]);
    exactTotal(second, b);
    expect(second.citations.every(c => bRecords.some(r => r.graphId === c.graphId && r.externalId === c.externalId)), 'B citations must all be accessible').toBe(true);
    expect(inaccessible.some(r => r.title && String(r.title).length > 3
      && !bRecords.some(allowed => allowed.title === r.title) && second.answer.includes(r.title)),
      'B answer leaked a title of an A-only record (title omitted)').toBe(false);
    expect(count(await s.db.read(definition, grants(identityB)))).toBe(b);
    apiB.evidence.status = 'passed';
  } catch (error) {
    apiB.evidence.status = observedStatus(s.info) === 'blocked' ? 'blocked' : 'failed';
    throw error;
  } finally {
    try { await apiB.finish(false); }
    finally { s.api.evidence.secondUser = apiB.evidence; }
  }
});

scenario('O05-39', 'counts-on', async s => {
  const total = count(await s.query('Neo4j logbooks total'));
  const full = await s.query('Neo4j full Port distribution');
  const populated = full.filter(r => r.value !== '(no value)');
  const missing = full.find(r => r.value === '(no value)');
  need(populated.length > 100 && missing && BigInt(missing.records) > 0n, 'O05-39 needs >100 Port values and separate missing-Port records');
  expect(sum(full)).toBe(total);
  const tail = sum(populated.slice(100));
  need(tail > 0n, 'O05-39 other-values tail must be positive');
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

scenario('O05-40', 'unified', async s => {
  const total = count(await s.query('Neo4j expected total'));
  need(total > 0n, 'O05-40 needs matching Bedrooms 2/3 + Deck 7 records');
  const first = await s.ask(0);
  expect(first.citations.length, 'Establish carry-forward with five listed examples').toBe(5);
  await s.db.sources(first, s.identity, 'apartments', ['2', '3']);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, total);
  followUpProof(turn, false);
});

scenario('O05-41', 'unified', async s => {
  const total = count(await s.query('Neo4j apartments expected total'));
  need(total > 0n && count(await s.query('Neo4j port-visits fixture')) > 0n, 'O05-41 needs Bedrooms 2 apartments and real port context');
  const windowQuery = s.source.blocks.find(q => q.label === 'Neo4j port-visits fixture:')!.text
    .replace('RETURN count(DISTINCT d)', "AND d.createdAtUtc >= datetime('2026-09-01T00:00:00Z') AND d.createdAtUtc < datetime('2026-10-01T00:00:00Z')\nRETURN count(DISTINCT d)");
  need(count(await s.db.read(windowQuery, grants(s.identity))) > 0n, 'O05-41 requires actual September port-visits for the first prompt');
  const first = await s.ask(0);
  await s.db.sources(first, s.identity, 'port-visits', undefined, false, true);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, total);
  followUpProof(turn, true);
});

scenario('O05-42', 'unified', async s => {
  const all = count(await s.query('Neo4j all apartments'));
  const september = count(await s.query('Neo4j September apartments'));
  need(all > september && count(await s.query('Neo4j September port-visits')) > 0n,
    'O05-42 requires port-visits in September and apartments outside September');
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

scenario('O05-43', 'unified', async s => {
  const all = count(await s.query('Neo4j all events'));
  const september = count(await s.query('Neo4j September events'));
  need(september > 0n && september < all, 'O05-43 requires events inside and outside September');
  const first = await s.ask(0);
  await s.db.sources(first, s.identity, 'events', undefined, false, true);
  const turn = await s.ask(1, first.sessionId);
  exactTotal(turn, september);
  responsesProof(turn);
  dates(turn, 'events', true);
});
