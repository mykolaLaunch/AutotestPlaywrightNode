import fs from 'fs';
import { expect, test } from '@playwright/test';
import inventory from '../../../qa/test-cases/october-05-merged-changes.json';
import { Row, need, observedStatus, parseJson, redact } from './support/october-02-api';
import { countCases } from './support/october-05-counts';
import { httpCases } from './support/october-05-http';
import { chatCases } from './support/october-05-chat';
import { faultCases } from './support/october-05-faults';
import { profile as loadProfile, arm, fixture, graph, scoped, Scenario, O05Api, Registration, HEAD } from './support/october-05-runtime';

// Default mode keeps a file sequential, while a failed case does not skip later cases.
// Run controlled fixtures with --workers=1, --retries=0 on a disposable stack.
test.describe.configure({ mode: 'default' });
test.use({ trace: 'off' }); // Bearer headers must not be captured in Playwright traces.
test.setTimeout(1_800_000);

const groups = [httpCases, countCases, chatCases, faultCases];
const registrations: Record<string, Registration> = {};
for (const group of groups) for (const [id, value] of Object.entries(group)) {
  if (registrations[id]) throw new Error(`Duplicate case registration ${id}`);
  registrations[id] = value;
}
const apiCases = inventory.cases.filter(c => c.group === 'api');
const sourceIds = apiCases.map(c => c.id).sort();
if (JSON.stringify(Object.keys(registrations).sort()) !== JSON.stringify(sourceIds))
  throw new Error('O05 registrations must exactly match the 52 source API cases');
const canonical = (rows: Row[]) => rows.map(row => JSON.stringify(row)).sort();

for (const source of apiCases) {
  const registration = registrations[source.id];
  test(`${source.id}: ${source.title}${registration.controlled ? ' @controlled' : ''}`, async ({ request, baseURL }, info) => {
    const clients: O05Api[] = [];
    let primaryError: unknown;
    let status = 'blocked';
    try {
      const profile = loadProfile();
      const prepared = fixture(profile, source.id);
      const target = arm(profile, registration.arm, baseURL);
      const number = Number(source.id.split('-')[1]);
      const isCount = number >= 25 && number <= 43;
      if (isCount) {
        need(profile.fixtureSnapshotConfirmed, 'confirm stable graph snapshot throughout count case');
        expect(target.recordCountsEnabled).toBe(registration.arm !== 'counts-off');
        if (registration.arm === 'undeclared-events') {
          expect(target.structuredCollections).toContain('apartments'); expect(target.structuredCollections).not.toContain('events');
        } else if (registration.arm !== 'counts-off') {
          const collection = [30, 32, 35, 36, 43].includes(number) ? 'events' : number === 39 ? 'logbooks' : 'apartments';
          need(target.structuredCollections.includes(collection), `declare ${collection} in this arm`);
        }
        if (registration.arm === 'unified') {
          need(target.unifiedAgentEnabled && target.unifiedFollowUpEnabled && target.structuredCollections.includes('port-visits'),
            'enable unified agent/follow-up and declare port-visits');
          if ([42, 43].includes(number)) need(target.searchProvider === 'openai' && target.toolApi === 'responses', 'OpenAI Responses search arm required');
        }
      }
      if (registration.controlled) {
        need(target.isolated && prepared.adapterModule && fs.existsSync(prepared.adapterModule), 'prepare actual isolated fixture adapterModule before any test actions');
        need(info.retry === 0, 'controlled fault cases require --retries=0; restore and prepare a fresh fixture before retry');
      }
      const alias = prepared.userAlias ?? 'A';
      const identity = profile.users[alias]; need(identity, `configure Corporate identity ${alias}`);
      const client = async (name: string, userAlias = alias): Promise<O05Api> => {
        const user = profile.users[userAlias]; need(user, `configure Corporate identity ${userAlias}`);
        const api = new O05Api(request, source.id, arm(profile, name, baseURL), user, profile, info, userAlias);
        api.evidence.profileArm = name;
        clients.push(api); await api.authenticate(); return api;
      };
      const api = await client(registration.arm);
      const snapshots: Array<{ query: string; parameters: Row; rows: Row[] }> = [];
      let oracle: ReturnType<typeof graph> | undefined;
      const scenario: Scenario = {
        source, profile, fixture: prepared, request, info, target, identity, api, clients, client,
        get db() { return oracle ??= graph(); },
        ask: (index, sessionId, options) => {
          expect(Boolean(source.prompts[index]), `Source prompt ${index + 1} must exist`).toBe(true);
          return test.step(`Prompt ${index + 1}`, () => api.ask(source.prompts[index], sessionId, options));
        },
        query: async (label, overrides = {}) => {
          const block = source.blocks.find(b => b.language === 'cypher' && b.label.replace(/:$/, '') === label);
          expect(Boolean(block), `Source query ${label} must exist`).toBe(true);
          const parameters = { ...scoped(identity), ...overrides };
          const rows = await scenario.db.read(block!.text, parameters);
          if (isCount) snapshots.push({ query: block!.text, parameters, rows });
          api.evidence.oracle[label] = { rowCount: rows.length,
            ...(rows[0]?.expected_total !== undefined ? { expectedTotal: rows[0].expected_total } : {}) };
          return rows;
        }
      };
      await test.step('Source scenario and expected results', () => registration.handler(scenario));
      for (const snapshot of snapshots) expect(canonical(await scenario.db.read(snapshot.query, snapshot.parameters)),
        'Graph fixture changed during case; use a stable ingestion snapshot').toEqual(canonical(snapshot.rows));
      status = 'passed';
    } catch (error) {
      primaryError = error;
      status = !info.annotations.some(a => a.type === 'fixture-restore-failure') && observedStatus(info) === 'blocked' ? 'blocked' : 'failed';
      throw error;
    } finally {
      let cleanupFailed = false;
      for (const api of clients) {
        api.evidence.status = status;
        try { await api.finish(false); } catch { cleanupFailed = true; api.evidence.cleanupFailure = true; }
        await info.attach(`${source.id}-${api.evidence.userAlias}-${clients.indexOf(api)}-evidence`, {
          body: Buffer.from(JSON.stringify(api.evidence, null, 2)), contentType: 'application/json'
        });
      }
      if (!clients.length) await info.attach(`${source.id}-setup`, { contentType: 'application/json',
        body: Buffer.from(JSON.stringify({ caseId: source.id, status, phase: 'setup', required: source.preconditions,
          blockedReasons: info.annotations.filter(a => a.type === 'skip').map(a => a.description) })) });
      if (cleanupFailed && (!primaryError || status === 'blocked')) throw new Error('Test-owned session cleanup failed; see evidence');
      if (cleanupFailed) info.annotations.push({ type: 'cleanup-failure', description: 'Cleanup also failed; original assertion retained' });
    }
  });
}

// Companion cases are not disguised as API passes. No .NET/Desktop commands are run here.
test.afterAll(async ({}, info) => {
  const file = process.env.OCT05_PROFILE_FILE;
  const profile = file && fs.existsSync(file) ? parseJson<Row>(fs.readFileSync(file, 'utf8')) : {};
  const results = inventory.cases.filter(c => c.group === 'companion').map(c => {
    const reportFile = profile.companionReports?.[c.id];
    let report: Row = {};
    if (reportFile && fs.existsSync(reportFile)) report = parseJson<Row>(fs.readFileSync(reportFile, 'utf8'));
    const verified = report.caseId === c.id && report.commit === HEAD && report.source && report.observedAtUtc
      && Number.isFinite(Date.parse(report.observedAtUtc)) && report.gatesVerified === true && report.assertionsExecuted > 0
      && [report.passed, report.failed, report.skipped].every(n => Number.isInteger(n) && n >= 0);
    const status = !verified || report.skipped > 0 || report.passed + report.failed === 0 ? 'blocked'
      : report.failed > 0 ? 'failed-reported-companion' : 'passed-reported-companion';
    return { caseId: c.id, title: c.title, status,
      ...(verified ? { source: redact(report.source), passed: report.passed, failed: report.failed,
        skipped: report.skipped, assertionsExecuted: report.assertionsExecuted } :
        { reason: 'Run real source companion with verified gates and assertions; no API substitute' }) };
  });
  await info.attach('O05-companion-summary', { body: Buffer.from(JSON.stringify(results, null, 2)), contentType: 'application/json' });
});
