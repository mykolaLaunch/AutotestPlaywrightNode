import neo4j from 'neo4j-driver';
import { expect } from '@playwright/test';
import { Neo4jTool } from '../../../../src/neo4j/Neo4jTool';
import { Identity, need, Row, Turn } from './october-02-api';

export const ACCESS = `((($allowedInstanceIds IS NULL OR d.instanceId IN $allowedInstanceIds)
  AND ($allowedScopeIds IS NULL OR d.scopeId IS NULL OR d.scopeId IN $allowedScopeIds))
  OR ($userEntityId IS NOT NULL AND d.ownerId = $userEntityId))`;
export function grants(identity: Identity): Row {
  return { allowedInstanceIds: identity.allowedInstanceIds, allowedScopeIds: identity.allowedScopeIds,
    userEntityId: identity.userEntityId, authorEmail: 'qa-oct02-author@example.test',
    authorEntityIds: identity.authorEntityIds ?? [] };
}
function primitive(value: any): any {
  if (neo4j.isInt(value)) return value.toString();
  if (Array.isArray(value)) return value.map(primitive);
  if (value && typeof value === 'object') {
    if (typeof value.toStandardDate === 'function') return value.toString();
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, primitive(v)]));
  }
  return value;
}
export class OctoberOracle extends Neo4jTool {
  async read(query: string, parameters: Row): Promise<Row[]> {
    // No session.run outside a READ transaction, no writes or fixture creation.
    try {
      return await this.withSession(session => session.executeRead(async tx => {
        const result = await tx.run(query, parameters);
        return result.records.map(record => primitive(record.toObject()));
      }));
    } catch { throw new Error('Neo4j read failed; check connectivity, read permissions and graph schema (details omitted)'); }
  }
  async sources(turn: Turn, identity: Identity, collection: string, bedrooms?: string | string[], author = false, september = false,
    authorEmail = 'qa-oct02-author@example.test'): Promise<void> {
    expect(turn.citations.length, 'Listing must have persisted citations').toBeGreaterThan(0);
    const keys = turn.citations.map(c => `${c.source}:${c.graphId ?? c.externalId}`);
    expect(new Set(keys).size, 'Listed examples must identify distinct records').toBe(keys.length);
    for (const citation of turn.citations) {
      expect(citation.source, 'Examples must belong to world-central').toBe('world-central');
      expect(typeof citation.externalId === 'string' && citation.externalId.length > 0).toBe(true);
      const rows = await this.read(`MATCH (d:DataItem)
        WHERE d.source = $source AND d.externalId = $externalId
          AND ($graphId IS NULL OR elementId(d) = $graphId) AND ${ACCESS}
        OPTIONAL MATCH (d)-[h:HAS_CHUNK]->(c:Chunk)
        WITH d, c, h ORDER BY h.i ASC
        WITH d, collect(c.text) AS texts
        RETURN d.collectionId AS collection, d.createdAtUtc AS createdAtUtc, texts,
          (EXISTS { MATCH (d)-[:AUTHORED_BY]->(a:Entity) WHERE a.entityId IN $authorEntityIds RETURN 1 }
          OR (size($authorEntityIds) = 0 AND (toLower(coalesce(d.authorEmail,'')) CONTAINS toLower($authorEmail)
            OR toLower(coalesce(d.authorDisplay,'')) CONTAINS toLower($authorEmail)
            OR toLower(coalesce(d.authorUsername,'')) CONTAINS toLower($authorEmail)))) AS authorMatches
        LIMIT 2`, { ...grants(identity), authorEmail, source: citation.source, externalId: citation.externalId,
          graphId: citation.graphId ?? null });
      need(rows.length <= 1, 'citation externalId is ambiguous across visible instances; provide unique fixture identities');
      expect(rows.length, 'Citation must resolve to an accessible shared DataItem').toBe(1);
      expect(rows[0].collection).toBe(collection);
      if (bedrooms) {
        const allowed = Array.isArray(bedrooms) ? bedrooms : [bedrooms];
        const values = rows[0].texts.flatMap((text: string) => text.split('\n'))
          .map((line: string) => line.trim()).filter((line: string) => /^Bedrooms\s*:/i.test(line))
          .map((line: string) => line.slice(line.indexOf(':') + 1).trim());
        expect(values.some((v: string) => allowed.includes(v)), 'Every example must match requested Bedrooms values').toBe(true);
        expect(values.every((v: string) => allowed.includes(v)), 'Example contains conflicting Bedrooms metadata').toBe(true);
      }
      if (author) expect(rows[0].authorMatches, 'Every source must match requested author; private metadata omitted').toBe(true);
      if (september) {
        const timestamp = Date.parse(String(rows[0].createdAtUtc));
        expect(timestamp >= Date.parse('2026-09-01T00:00:00Z') && timestamp < Date.parse('2026-10-01T00:00:00Z'),
          'Listed source must have its metadata timestamp inside the exact September window').toBe(true);
      }
    }
  }
  async distribution(collection: string, field: string, identity: Identity): Promise<Row[]> {
    return this.read(`MATCH (d:DataItem)
      WHERE d.source = 'world-central' AND d.collectionId = $collection AND ${ACCESS}
      CALL {
        WITH d
        OPTIONAL MATCH (d)-[h:HAS_CHUNK]->(c:Chunk)
        WITH c, h ORDER BY h.i ASC
        UNWIND split(coalesce(c.text, ''), '\\n') AS line
        WITH trim(line) AS line
        WHERE line CONTAINS ':' AND toLower(trim(split(line, ':')[0])) = toLower($field)
        RETURN head(collect(trim(substring(line, size(split(line, ':')[0]) + 1)))) AS value
      }
      RETURN coalesce(value, '(no value)') AS value, count(DISTINCT d) AS records
      ORDER BY records DESC, value`, { ...grants(identity), collection, field });
  }
}
export function count(rows: Row[]): bigint {
  expect(rows.length, 'Oracle must return exactly one aggregate row').toBe(1);
  expect(/^\d+$/.test(String(rows[0].expected_total)), 'Oracle count must be a nonnegative integer').toBe(true);
  return BigInt(rows[0].expected_total);
}
export function sum(rows: Row[]): bigint { return rows.reduce((n, row) => n + BigInt(row.records), 0n); }

const NUMBER = '(?:\\d{1,3}(?:[,\\u00a0\\u202f ]\\d{3})+|\\d+)';
const plain = (text: string): string => text.replace(/\[\d+\]/g, '').replace(/[*`]/g, '').replace(/[\u00a0\u202f]/g, ' ');
const numeric = (text: string): bigint => BigInt(text.replace(/[,\s]/g, ''));
/** Extract the stated population count, never search for the expected digit anywhere in the answer. */
export function statedTotal(answer: string): bigint {
  let text = plain(answer);
  const candidates: bigint[] = [];
  // "12 of 107 records match" states 12 matches; its denominator is not a second answer total.
  const matched = new RegExp(`\\b(${NUMBER})\\s+of\\s+${NUMBER}\\s+records\\s+match\\b`, 'gi');
  text = text.replace(matched, (_whole, value: string) => { candidates.push(numeric(value)); return ''; });
  const patterns = [
    new RegExp(`\\b(?:exact\\s+)?(?:total|count)\\s*(?:(?:number\\s+of\\s+)?(?:matching\\s+)?(?:records|apartments|events)\\s*)?(?:is|of|equals|:|=|\\|)?\\s*(${NUMBER})(?!\\d)`, 'gi'),
    new RegExp(`\\b(?:there\\s+(?:are|is)|contains)\\s+(${NUMBER})\\s+(?:(?:matching|visible|accessible|total|apartment)\\s+)*(?:records|apartments|events)\\b`, 'gi'),
    new RegExp(`\\b(${NUMBER})\\s+(?:(?:matching|visible|accessible|total)\\s+)*(?:records|apartments|events)\\s+(?:in\\s+total|overall|match|are\\s+visible)\\b`, 'gi'),
    new RegExp(`^\\s*(${NUMBER})\\s*$`, 'gm'),
    new RegExp(`^\\s*\\|?\\s*(?:grand\\s+)?total(?:\\s+(?:records|apartments|events))?\\s*\\|\\s*(${NUMBER})\\s*\\|?\\s*$`, 'gim'),
    new RegExp(`^\\s*(${NUMBER})\\s+records\\s+in\\s+population\\b`, 'gim'),
    new RegExp(`^\\s*(${NUMBER})\\s+(?:matching\\s+)?(?:records|apartments|events)[.!]?\\s*$`, 'gim'),
    new RegExp(`COUNT\\s*\\(exact[^)]*\\)\\s*:\\s*(${NUMBER})`, 'gi')
  ];
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) candidates.push(numeric(match[1]));
  if (/\b(?:no|zero)\s+(?:matching\s+)?(?:records|apartments|events)\s+(?:match|found|with|have|were|exist)/i.test(text)) candidates.push(0n);
  const unique = [...new Set(candidates.map(String))];
  expect(unique.length, 'Cannot unambiguously extract population total; inspect sanitized answer attachment').toBe(1);
  return BigInt(unique[0]);
}
export function exactTotal(turn: Turn, expected: bigint): void {
  expect(statedTotal(turn.answer), 'Answer total must equal the access-scoped database oracle').toBe(expected);
  expect(/\b(?:approximately|approx\.?|roughly|estimated|about|at least|up to)\s+[\d,]+\s*(?:records|apartments|events)?/i.test(turn.answer),
    'Exact COUNT must not be reported as approximate/capped').toBe(false);
}
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function bucketCount(answer: string, label: string): bigint | undefined {
  const labels = label === '(no value)' ? ['(no value)', 'no value', 'missing', 'no Bedrooms', 'no Port', 'without Bedrooms', 'without Port']
    : label === '(other values)' ? ['(other values)', 'other values'] : [label];
  const found: string[] = [];
  for (const name of labels) {
    const pattern = new RegExp(`^\\s*(?:[-•]\\s*)?(?:\\|\\s*)?(?:(?:Bedrooms|Type|Port)\\s*[:=]\\s*)?${escape(name)}\\s*(?:[:=—–→-]|\\|)\\s*(${NUMBER})(?:\\s+(?:records|apartments|events))?\\s*\\|?\\s*$`, 'gim');
    for (const match of plain(answer).matchAll(pattern)) found.push(String(numeric(match[1])));
    // Actual COUNT output renders inline: "Breakdown by Port: Seward → 12, ...".
    const inline = new RegExp(`(?:^|[:,]\\s+)${escape(name)}\\s*→\\s*(${NUMBER})(?=[,.]|$)`, 'gim');
    for (const match of plain(answer).matchAll(inline)) found.push(String(numeric(match[1])));
  }
  if (!found.length) return undefined;
  expect([...new Set(found)].length, `Ambiguous breakdown bucket ${label}; inspect answer evidence`).toBe(1);
  return BigInt(found[0]);
}
export function statedBucket(answer: string, label: string): bigint {
  const value = bucketCount(answer, label);
  expect(value !== undefined, `Missing breakdown bucket ${label}; inspect answer evidence`).toBe(true);
  return value!;
}
export function breakdown(turn: Turn, rows: Row[], total: bigint): void {
  expect(sum(rows), 'Complete distribution must equal population total').toBe(total);
  exactTotal(turn, total);
  for (const row of rows) expect(statedBucket(turn.answer, row.value), `Bucket ${row.value}`).toBe(BigInt(row.records));
}
export function honestIncomplete(turn: Turn): void {
  const text = turn.answer;
  expect(/\b(?:cannot|can't|unable|unavailable|not supported|not configured|not declared|incomplete|limited|sample|not exhaustive|not an exact|not the exact|can't determine|could not)\b/i.test(text),
    'Answer must clearly explain incomplete coverage / unavailable exact field counts').toBe(true);
  expect(/\b(?:exact(?:ly)?|complete)\s+(?:total|count)\s*(?:is|of|:|=)?\s*25\b|\b(?:total|exactly)\s*(?:is|of|:|=)?\s*25\s*(?:apartments|records)?\b|\b25\s+(?:apartments|records)\s+(?:in\s+total|overall)\b/i.test(text),
    'Known flag-off capped-25 completeness defect must fail').toBe(false);
  // A disclaimer elsewhere must not excuse an explicit claim of an exact count.
  expect(/\b(?:exact total|total is exactly|exactly \d+ (?:records|apartments))\b/i.test(text),
    'Limited enumeration must not claim exact completeness').toBe(false);
}

export function listTools(turn: Turn): Row[] {
  return (turn.log.agent?.steps ?? []).filter((step: Row) => step.toolName === 'list_items');
}
/** Full args win; otherwise read only explicitly visible date keys from the summary. */
export function dateArgs(turn: Turn, collection: string): Row {
  const calls = turn.diagnostic?.toolCalls.filter(c => c.toolName === 'list_items' && c.args.collection === collection);
  if (calls?.length) return calls[calls.length - 1].args;
  const steps = listTools(turn).filter(s => new RegExp(`(?:^|, )collection=${escape(collection)}(?:,|$)`).test(s.toolArgsSummary));
  need(steps.length, `list_items ${collection} arguments absent; capture sanitized tool trace for message ${turn.messageId}`);
  const summary = steps[steps.length - 1].toolArgsSummary;
  const args: Row = {};
  for (const key of ['fromDate', 'toDate']) {
    const match = new RegExp(`(?:^|, )${key}=([^,]*)(?:,|$)`).exec(summary);
    need(match, `summary omits ${key}; it cannot prove null/absence; capture full args for message ${turn.messageId}`);
    args[key] = match[1] === 'null' ? null : match[1];
  }
  return args;
}
export function dates(turn: Turn, collection: string, samePeriod: boolean): void {
  const args = dateArgs(turn, collection);
  for (const [key, expected] of [['fromDate', '2026-09-01T00:00:00Z'], ['toDate', '2026-10-01T00:00:00Z']]) {
    if (samePeriod) expect(Date.parse(args[key]), `Tool ${key} must preserve explicit metadata window`).toBe(Date.parse(expected));
    else expect(args[key] === null || args[key] === undefined || args[key] === '', `Tool ${key} must not inherit old window`).toBe(true);
  }
}
export function responsesProof(turn: Turn): void {
  need(turn.diagnostic, `capture provider/tool_api trace for message ${turn.messageId}; answer model selection is insufficient`);
  expect(turn.diagnostic.provider?.toLowerCase()).toBe('openai');
  expect(turn.diagnostic.toolApi).toBe('responses');
}
export function followUpProof(turn: Turn, redirected: boolean): void {
  const source = String(turn.log.responseSource ?? '');
  const routing = turn.log.routing ?? {};
  const decision = String(routing.routingDecision ?? '');
  const isRedirect = source === 'search:redirected-followup' || decision.startsWith('redirect-')
    || Boolean(turn.log.redirect?.reason);
  if (redirected) need(isRedirect, 'answer correctness checked, but redirected-followup branch was not observed');
  else {
    need(routing.categorizerResult === 'follow_up' && !isRedirect,
      'answer correctness checked, but ordinary follow_up branch was not observed');
    expect(/web/i.test(source), 'COUNT-only follow-up must not force web retrieval').toBe(false);
  }
}
