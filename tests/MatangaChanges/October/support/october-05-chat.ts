import fs from 'fs';
import { expect } from '@playwright/test';
import { Row, need, integerId, parseJson } from './october-02-api';
import { Registration, Scenario, O05Api, O05Turn, controlled, observation, graph, scoped, companion } from './october-05-runtime';

export const chatCases: Record<string, Registration> = {};
const register = (id: string, arm: string, handler: (s: Scenario) => Promise<void>, fault = false) => {
  chatCases[id] = { arm, handler, controlled: fault };
};
const askToClarify = (text: string) => /clarif|specify|which|surname|apartment|confirm|mismatch|contradict/i.test(text);
export function field(value: Row, dotted: string): unknown { return dotted.split('.').reduce((v, key) => v?.[key], value as any); }
function dialect(text: string, american: boolean): void {
  for (const word of american ? ['organized', 'colorful', 'center', 'recognized'] : ['organised', 'colourful', 'centre', 'recognised']) {
    expect(new RegExp(`\\b${word}\\b`, 'i').test(text), `Expected spelling ${word}`).toBe(true);
  }
}
function answerProvider(turn: O05Turn, provider: string, model?: string): void {
  const config = turn.log.config?.answer;
  need(config?.provider && config?.model, 'answer-stage provider/model evidence is missing (search provider is insufficient)');
  expect(config.provider.toLowerCase()).toBe(provider.toLowerCase());
  if (model) expect(config.model === model || `${config.provider}/${config.model}` === model, 'Actual answer model must match selected fixture').toBe(true);
}
async function schema(s: Scenario, api = s.api): Promise<void> {
  const actions = await api.get<Row[]>('/api/actions');
  const action = actions.find(a => a.id === s.fixture.actionId);
  need(action?.isAvailable && action.schemaUrl, 'enabled WorldCentral action catalog and schema are required');
  const url = new URL(action.schemaUrl, api.arm.baseURL);
  expect(url.origin).toBe(new URL(api.arm.baseURL).origin);
  const response = await api.response('get', `${url.pathname}${url.search}`); expect(response.status()).toBe(200);
  const value = parseJson<Row>(await response.text());
  need(s.fixture.paths?.passengerId && s.fixture.paths?.apartmentNumber && s.fixture.paths?.description,
    'record actual passenger/apartment/description paths from the action schema in fixture.paths');
  for (const key of Object.values(s.fixture.paths) as string[]) {
    expect(JSON.stringify(value).includes(`"${key.split('.').pop()}"`), `Draft path ${key} must exist in real action schema`).toBe(true);
  }
}
async function draftRows(s: Scenario, turn: O05Turn, api = s.api): Promise<Row[]> {
  const refs: Array<{ actionId: string; draftId: string }> = [];
  const visit = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (v.draftId && v.actionId) refs.push({ actionId: v.actionId, draftId: integerId(v.draftId) });
    for (const child of Object.values(v)) { if (Array.isArray(child)) child.forEach(visit); else if (child && typeof child === 'object') visit(child); }
  };
  for (const event of turn.events.filter(e => e.data !== '[DONE]' && /draft|action/i.test(e.type + e.data))) {
    let data: Row;
    try { data = parseJson<Row>(event.data); } catch { continue; } // Status-only data is not JSON.
    visit(data);
  }
  let rows: Row[];
  if (refs.length) {
    const distinct = [...new Map(refs.map(r => [`${r.actionId}:${r.draftId}`, r])).values()];
    rows = await Promise.all(distinct.map(r => api.get<Row>(`/api/actions/${encodeURIComponent(r.actionId)}/drafts/${r.draftId}`)));
  } else rows = await api.get<Row[]>(`/api/actions/${encodeURIComponent(s.fixture.actionId)}/drafts?sessionId=${turn.sessionId}`);
  expect(Array.isArray(rows)).toBe(true);
  expect(rows.every(r => r.actionId === s.fixture.actionId), 'Drafts must belong to the expected action').toBe(true);
  for (const row of rows) {
    expect(row.status?.toLowerCase()).toBe('pending');
    expect(row.submittedAtUtc ?? null, 'Never submit drafts to WorldCentral').toBeNull();
  }
  api.evidence.drafts ??= [];
  api.evidence.drafts.push(...rows.map(r => ({ draftId: integerId(r.draftId), actionId: r.actionId, schemaId: r.schemaId, status: r.status })));
  return rows;
}
async function readyDraft(s: Scenario, initial: O05Turn, api = s.api): Promise<Row> {
  let turn = initial;
  let rows = await draftRows(s, turn, api);
  const replies = s.fixture.clarifications ?? [];
  for (let attempt = 0; !rows.length && attempt < Math.min(3, replies.length); attempt++) {
    const reply = replies.find((r: Row) => new RegExp(r.when, 'i').test(turn.answer));
    need(reply?.answer, 'provide English service/date clarifications for the actual question, using the test fixture only');
    turn = await api.ask(reply.answer, turn.sessionId);
    rows = await draftRows(s, turn, api);
  }
  expect(rows.length, 'An unambiguous request must yield exactly one pending draft').toBe(1);
  return rows[0];
}
function passenger(s: Scenario, row: Row, name: string): void {
  const expected = s.fixture.passengers?.[name];
  need(expected?.uuid && expected.apartment && expected.type && expected.source,
    `record ${name} UUID/type/apartment from live WorldCentral UI/provider, not Neo4j roster`);
  expect(String(field(row.fields, s.fixture.paths.passengerId)).toLowerCase() === String(expected.uuid).toLowerCase(), 'Draft passenger UUID must match WorldCentral oracle').toBe(true);
  expect(String(field(row.fields, s.fixture.paths.apartmentNumber)).replace(/^0+/, '')).toBe(String(expected.apartment).replace(/^0+/, ''));
  if (s.fixture.paths.serviceId) {
    need(s.fixture.serviceId, 'record actual QA service identity from WorldCentral');
    expect(String(field(row.fields, s.fixture.paths.serviceId)) === String(s.fixture.serviceId), 'Correct QA service required').toBe(true);
  }
}
function lookup(turn: O05Turn): Row {
  const value = (turn.diagnostic as Row | undefined)?.passengerLookup;
  need(value?.source && Array.isArray(value.requests) && value.modelResult, `capture actual search_passengers provider requests/result for message ${turn.messageId}`);
  return value;
}

register('O05-53', 'files', async s => {
  const phrases = [['amber desktop 505', 'violet server 505'], ['amber desktop 505'], ['violet server 505'], ['amber desktop 505']];
  for (let i = 0; i < 4; i++) {
    const turn = await s.ask(i);
    for (const phrase of phrases[i]) expect(turn.answer.includes(phrase), 'Directive must find the correct connected control phrase').toBe(true);
    expect(/unknown source/i.test(turn.answer)).toBe(false);
    const allowed = i === 0 ? ['local-files', 'file-system'] : i === 2 ? ['file-system'] : ['local-files'];
    expect(turn.citations.length).toBeGreaterThan(0);
    expect(turn.citations.every(c => allowed.includes(c.source)), 'Directive must restrict citations to intended sources').toBe(true);
    if (i === 0) expect(new Set(turn.citations.map(c => c.source)).size).toBe(2);
    else expect(phrases[0].filter(p => !phrases[i].includes(p)).some(p => turn.answer.includes(p))).toBe(false);
  }
  const absent = await s.client('no-local-files');
  const response = await absent.ask(s.source.prompts[1], '', { expectedError: true });
  const error = JSON.stringify(response.error);
  expect(/not connected|no connected source|disconnected/i.test(error)).toBe(true);
  expect(/unknown source/i.test(error)).toBe(false);
  need(s.fixture.forceLocalTraceFile && fs.existsSync(s.fixture.forceLocalTraceFile), 'separate actual @local ForceLocal trace needed; source inventory has no @local prompt');
  const trace = parseJson<Row>(fs.readFileSync(s.fixture.forceLocalTraceFile, 'utf8'));
  expect(trace.directive).toBe('@local'); expect(trace.mode).toBe('ForceLocal'); expect(Boolean(trace.source)).toBe(true);
});

register('O05-54', 'default', async s => {
  const block = s.source.blocks.find(b => b.label === 'Neo4j fixture texts:')!;
  const rows = await graph().read(block.text, scoped(s.identity));
  need(rows.some(r => String(r['c.text']).includes('QA OctFive Resident') && String(r['c.text']).includes('705'))
    && rows.some(r => String(r['c.text']).includes('QA OctFive Guest') && String(r['c.text']).includes('706')),
  'normal-sync roster/descriptor fixture with Resident 705 and future Guest 706 is missing');
  const turn = await s.ask(0);
  expect(/QA OctFive Resident[\s\S]{0,180}\b705\b|\b705\b[\s\S]{0,180}QA OctFive Resident/i.test(turn.answer)).toBe(true);
  expect(/QA OctFive Guest[\s\S]{0,180}\b706\b|\b706\b[\s\S]{0,180}QA OctFive Guest/i.test(turn.answer)).toBe(true);
  expect(/future|scheduled|booking/i.test(turn.answer), 'Future scheduled stay must not be called confirmed physical presence').toBe(true);
  need(s.fixture.multiApartmentIdentity && s.fixture.multiApartmentDisplay && s.fixture.unknownApartmentIdentity
    && s.fixture.forbiddenInventedApartment, 'prepare multiple-apartment and unknown-apartment descriptor subfixtures');
  const grouped = rows.filter(r => String(r['c.text']).includes(s.fixture.multiApartmentIdentity));
  expect(grouped.some(r => String(r['c.text']).includes(s.fixture.multiApartmentDisplay)), 'Multiple apartments must be slash-separated in one identity group').toBe(true);
  const unknown = rows.filter(r => String(r['c.text']).includes(s.fixture.unknownApartmentIdentity)); need(unknown.length, 'unknown-apartment identity was not indexed');
  expect(unknown.every(r => !String(r['c.text']).includes(s.fixture.forbiddenInventedApartment)), 'Unknown apartments cannot be invented').toBe(true);
});

register('O05-55', 'american', async s => {
  need(s.target.responseLanguage === 'American English', 'American English active profile required');
  const gaps: string[] = [];
  for (const provider of ['openai', 'anthropic', 'google']) {
    const selected = s.profile.models?.[provider];
    if (!selected || !s.profile.arms[selected.arm]?.configurationConfirmed) { gaps.push(provider); continue; }
    const api = await s.client(selected.arm);
    for (let repeat = 0; repeat < 3; repeat++) {
      const turn = await api.ask(s.source.prompts[0], '', { model: selected.model });
      answerProvider(turn, selected.provider, selected.model); dialect(turn.answer, true);
    }
  }
  await schema(s);
  need(s.fixture.paths.serviceId && s.fixture.serviceId, 'correct passenger/service assertion needs actual QA service schema path and identity');
  const draft = await readyDraft(s, await s.ask(1));
  passenger(s, draft, 'octFiveResident'); dialect(String(field(draft.fields, s.fixture.paths.description)), true);
  need(!gaps.length, `other provider arms checked; unavailable required providers: ${gaps.join(', ')}`);
});

register('O05-56', 'british', async s => {
  need(s.target.responseLanguage === 'British English', 'British response-language arm required');
  dialect((await s.ask(0)).answer, false);
  const blank = await s.client('language-blank'); const blankTurn = await blank.ask(s.source.prompts[0]);
  need((blankTurn.diagnostic as Row | undefined)?.answerSystemPrompt, 'capture real answer prompt to prove blank setting omits house-language instruction');
  expect(/house.language|American English|British English/i.test((blankTurn.diagnostic as Row).answerSystemPrompt)).toBe(false);
  const american = await s.client('american');
  const spanish = await american.ask(s.source.prompts[1]); expect(/biblioteca/i.test(spanish.answer)).toBe(true);
  expect(/\b(?:una|un|donde|libros|lugar|es)\b/i.test(spanish.answer)).toBe(true);
  const german = await american.ask(s.source.prompts[2]); expect(/\bBibliothek\b/.test(german.answer) && /neun|9/.test(german.answer)).toBe(true);
  const quote = await american.ask(s.source.prompts[3]);
  for (const exact of ['The colourful centre recognised the guest.', 'Colourful Centre', 'C:\\colourful\\centre.txt', 'recognised_colour']) expect(quote.answer.includes(exact), `Preserve exact quoted string ${exact}`).toBe(true);
});

register('O05-57', 'american', async s => {
  const openai = s.profile.models?.openai; need(openai, 'working OpenAI answer model and web-search fixture required');
  const api = await s.client(openai.arm);
  const turn = await api.ask(s.source.prompts[0], '', { model: openai.model }); answerProvider(turn, 'openai', openai.model);
  expect(/___|\[rate\]|to be confirmed/i.test(turn.answer), 'Do not leave public price placeholders').toBe(false);
  expect(/approx|estimat|typical|average/i.test(turn.answer)).toBe(true);
  need((turn.diagnostic as Row | undefined)?.hotels, 'capture the three proposed public hotel fields/source URLs for semantic field completeness');
  const hotels = (turn.diagnostic as Row).hotels;
  expect(hotels.length).toBe(3);
  for (const hotel of hotels) {
    expect(Boolean(hotel.name && hotel.address && /^https?:\/\//.test(hotel.website) && hotel.currency && hotel.estimatedNightlyRate > 0)).toBe(true);
    expect(turn.answer.includes(hotel.name) && turn.answer.includes(hotel.address) && turn.answer.includes(hotel.website)).toBe(true);
    expect(turn.answer.includes(hotel.currency), 'Estimate must state a currency').toBe(true);
    expect(hotel.priceSource).toBe('public-estimate');
  }
  const connected = await api.ask(s.source.prompts[1], '', { model: openai.model }); expect(connected.answer.includes('coral triangle 505')).toBe(true);
  const anthropic = s.profile.models?.anthropic; need(anthropic, 'OpenAI and file arms checked; Anthropic companion model unavailable');
  const other = await s.client(anthropic.arm); const result = await other.ask(s.source.prompts[0], '', { model: anthropic.model }); answerProvider(result, 'anthropic', anthropic.model);
  const diagnostic = result.diagnostic as Row | undefined; need(diagnostic?.answerSystemPrompt && s.fixture.openAiSpecificPromptMarker,
    'real Anthropic system-prompt trace and source-defined OpenAI-only marker required');
  expect(diagnostic.answerSystemPrompt.includes(s.fixture.openAiSpecificPromptMarker)).toBe(false);
});

register('O05-84', 'actions', async s => {
  await schema(s);
  for (let i = 0; i < 3; i++) {
    const turn = await s.ask(i); const row = await readyDraft(s, turn); passenger(s, row, 'resident');
    expect(/which apartment|what apartment|apartment number\?/i.test(turn.answer), 'Unambiguous apt 705 must not request it again').toBe(false);
    expect(String(field(row.fields, s.fixture.paths.description))).toBe('QA-OCT05 passenger lookup check.');
  }
});

register('O05-85', 'actions', async s => {
  await schema(s);
  for (const [index, name] of [[0, 'resident'], [1, 'guest'], [2, 'socialResident']] as const) {
    const turn = await s.ask(index); const rows = await draftRows(s, turn);
    if (!rows.length && askToClarify(turn.answer)) continue;
    expect(rows.length).toBe(1); passenger(s, rows[0], name);
    expect(s.fixture.passengers[name].type).toBe(name === 'guest' ? 'G' : name === 'socialResident' ? 'S' : 'R');
  }
  const contradiction = await s.ask(3); expect(askToClarify(contradiction.answer)).toBe(true);
  expect(/resident|guest|mismatch|contradict|706|type/i.test(contradiction.answer)).toBe(true);
  const rows = await draftRows(s, contradiction);
  for (const row of rows) {
    const selected = field(row.fields, s.fixture.paths.passengerId);
    expect(!selected || (s.fixture.paths.requiresPassengerConfirmation
      && field(row.fields, s.fixture.paths.requiresPassengerConfirmation) === true), 'Wrong passenger must not become a ready draft before confirmation').toBe(true);
  }
});

register('O05-86', 'actions', async s => {
  await schema(s);
  need(s.fixture.sourcePaulMatches > 40 && s.fixture.residentSourcePosition > 20 && s.fixture.rarePageSize < 100,
    'controlled live WorldCentral ordering: >40 Paul candidates, R/705 beyond old limit, complete rare page');
  const first = await s.ask(0); const trace = lookup(first); const result = trace.modelResult;
  expect(trace.requests.some((r: Row) => {
    const url = new URL(r.url); return /\/api\/passengers$/.test(url.pathname) && url.searchParams.get('PageSize') === '100'
      && url.searchParams.get('sortField') === 'onBoardTo' && url.searchParams.get('isDesc') === 'true';
  }), 'Provider must use live passenger endpoint with PageSize100 and source ordering').toBe(true);
  expect(result.totalReturned).toBeLessThanOrEqual(40); expect(result.truncated).toBe(true);
  if (trace.requests.some((r: Row) => r.returnedRows >= 100)) expect(result.totalMatched).toBeUndefined();
  expect(askToClarify(first.answer), 'Overflow requires narrowing, not final not-found').toBe(true);
  const candidates = result.candidates; expect(Array.isArray(candidates) && candidates.length > 0).toBe(true);
  const day = s.fixture.executionDate; need(day, 'record execution DateOnly and provider onboard fixture dates');
  const rank = (c: Row) => (c.onboardFrom <= day && c.onboardTo >= day ? 0 : 2) + (['R', 'S'].includes(c.type) ? 0 : 1);
  expect(candidates.every((c: Row, i: number) => i === 0 || rank(candidates[i - 1]) <= rank(c)), 'Onboard-today then resident ranking').toBe(true);
  const narrowed = await s.ask(1, first.sessionId); passenger(s, await readyDraft(s, narrowed), 'resident');
  const narrowTrace = lookup(narrowed);
  expect(narrowTrace.requests.some((r: Row) => r.returnedRows < 100)).toBe(true);
});

register('O05-87', 'faults', async s => controlled(s, async driver => {
  await schema(s); await observation(s, driver, 'fail-all-passenger-searches');
  const first = await s.ask(0); const failed = lookup(first);
  expect(failed.modelResult.lookupFailed).toBe(true); expect(failed.modelResult.totalMatched).not.toBe(0);
  expect(failed.requests.length, 'Passenger search retries once').toBeGreaterThanOrEqual(2);
  expect(/unavailable|unable|failed|cannot|could not/i.test(first.answer)).toBe(true);
  expect((await draftRows(s, first)).length, 'Failed search must not invent a passenger draft').toBe(0);
  await observation(s, driver, 'restore-passenger-provider');
  const empty = await s.ask(1); const healthy = lookup(empty);
  expect(healthy.modelResult.lookupFailed ?? false).toBe(false); expect(healthy.modelResult.totalMatched).toBe(0);
  expect(askToClarify(empty.answer)).toBe(true); expect((await draftRows(s, empty)).length).toBe(0);
}), true);

register('O05-88', 'actions', async s => {
  await schema(s); need(s.fixture.updateRecordId, 'prepare QA-OCT05-UPDATE record owned by test WorldCentral account');
  const row = await readyDraft(s, await s.ask(0)); passenger(s, row, 'resident');
  need(s.fixture.paths.recordId, 'actual update record identity path required');
  expect(String(field(row.fields, s.fixture.paths.recordId)) === String(s.fixture.updateRecordId)).toBe(true);
  expect(String(field(row.fields, s.fixture.paths.description))).toBe('QA-OCT05 updated passenger check.');
  need(s.fixture.updateBaselineFields, 'capture full schema-mapped original QA entry fields to prove description-only change');
  const withoutDescription = (value: Row): Row => {
    const copy = structuredClone(value); const parts = s.fixture.paths.description.split('.');
    let parent = copy;
    for (const key of parts.slice(0, -1)) { if (!parent?.[key]) return copy; parent = parent[key]; }
    delete parent[parts[parts.length - 1]]; return copy;
  };
  expect(withoutDescription(row.fields), 'Update must preserve every original field besides description').toEqual(withoutDescription(s.fixture.updateBaselineFields));
});

register('O05-96', 'categorizer-default', async s => {
  const config = s.target.categorizer;
  need(config?.provider === 'openai' && config.model === 'gpt-5.6-luna' && config.thinkingLevel === 'off' && !config.override,
    'shipped categorizer default profile without client overrides required');
  for (let i = 0; i < 3; i++) {
    const turn = await s.ask(i); const actual = turn.log.config?.categorizer;
    need(actual && turn.log.routing?.categorizerResult, `prompt ${i + 1}: categorizer bypass cannot prove this case`);
    expect(actual.provider).toBe('openai'); expect(actual.model).toBe('gpt-5.6-luna'); expect(actual.thinkingLevel).toBe('off');
    if (i === 0) expect(turn.answer.includes('coral triangle 505')).toBe(true);
    if (i === 1) {
      expect(turn.citations.length).toBeGreaterThan(0);
      await s.db.sources(turn, s.identity, 'apartments');
    }
  }
});

register('O05-98', 'faults', async s => controlled(s, async driver => {
  const model = s.fixture.anthropicModel; need(model, 'fake Anthropic test model selection required');
  for (const [type, status] of [['overloaded_error', 529], ['api_error', 500], ['rate_limit_error', 429]] as const) {
    const observed: number[] = [];
    for (const phase of ['streamed', 'upfront']) {
      await observation(s, driver, `${phase}-${type}`);
      const turn = await s.ask(0, undefined, { expectedError: true, model });
      expect(turn.failed).toBe(true);
      const diagnostic = turn.diagnostic as Row | undefined;
      const numeric = turn.error?.statusCode ?? turn.error?.httpStatus ?? diagnostic?.upstreamStatus;
      need(numeric !== undefined, 'typed upstream HTTP status must be captured from actual error/controller trace');
      expect(Number(numeric)).toBe(status); observed.push(Number(numeric));
      if (phase === 'streamed') expect(turn.events.some(e => e.type === 'message' && e.data !== '[DONE]' && parseJson<Row>(e.data).token), 'Fault arm must emit partial tokens before provider error').toBe(true);
    }
    expect(observed[0]).toBe(observed[1]);
  }
  await observation(s, driver, 'healthy-anthropic');
  const healthy = await s.ask(0, undefined, { model }); expect(healthy.answer.trim()).toBe('QA-OCT05 Anthropic stream check.');
  companion(s, 'O05-98'); // Actual Desktop wording capture; API status parity alone is insufficient.
}), true);

register('O05-100', 'unified', async s => {
  await schema(s);
  need(s.fixture.sessionId && s.fixture.draftId && s.fixture.oldMessageId && s.target.unifiedFollowUpEnabled, 'owned >50-message session and older pending draft fixture required');
  const sessionId = integerId(s.fixture.sessionId); const draftId = integerId(s.fixture.draftId);
  const newest = await s.api.get<Row[]>(`/chat/sessions/${sessionId}/messages?limit=50`);
  expect(newest.length).toBe(50); expect(newest.some(r => integerId(r.id) === integerId(s.fixture.oldMessageId))).toBe(false);
  const older = await s.api.get<Row[]>(`/chat/sessions/${sessionId}/messages?limit=500&before=${integerId(newest[0].id)}`);
  need(older.some(r => integerId(r.id) === integerId(s.fixture.oldMessageId)), 'old draft message must really belong to this owned conversation');
  const endpoint = `/api/actions/${encodeURIComponent(s.fixture.actionId)}/drafts/${draftId}`;
  const initial = await s.api.get<Row>(endpoint); expect(initial.status?.toLowerCase()).toBe('pending');
  const drafts = await s.api.get<Row[]>(`/api/actions/${encodeURIComponent(s.fixture.actionId)}/drafts?sessionId=${sessionId}`);
  expect(drafts.some(r => integerId(r.draftId) === draftId)).toBe(true);
  try {
    const turn = await s.ask(0, sessionId);
    expect(turn.events.some(e => /draft/i.test(e.type + e.data) && e.data.includes(draftId)), 'Same draft update event required').toBe(true);
    const updated = await s.api.get<Row>(endpoint);
    expect(integerId(updated.draftId)).toBe(draftId); expect(field(updated.fields, s.fixture.paths.description)).toBe('QA-OCT05 unloaded draft updated');
    expect(updated.status?.toLowerCase()).toBe('pending'); expect(updated.submittedAtUtc ?? null).toBeNull();
    const after = await s.api.get<Row[]>(`/api/actions/${encodeURIComponent(s.fixture.actionId)}/drafts?sessionId=${sessionId}`);
    expect(after.map(r => integerId(r.draftId)).sort()).toEqual(drafts.map(r => integerId(r.draftId)).sort());
    companion(s, 'O05-100'); // Main and Sidecar unloaded-card observations must both actually execute.
  } finally {
    const restored = await s.api.response('patch', endpoint, { fieldsPatch: initial.fields });
    expect(restored.status(), 'Restore the prepared draft fields').toBe(200);
  }
});
