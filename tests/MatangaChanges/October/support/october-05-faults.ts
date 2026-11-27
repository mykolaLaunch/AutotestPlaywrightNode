import { expect } from '@playwright/test';
import { Row, need } from './october-02-api';
import { Registration, Scenario, controlled, observation, postgres } from './october-05-runtime';

// Drivers operate disposable infrastructure; assertions stay here rather than in the driver.
export const faultCases: Record<string, Registration> = {};
const register = (id: string, run: (s: Scenario, observe: (step: string) => Promise<Row>) => Promise<void>) => {
  faultCases[id] = { arm: 'faults', controlled: true,
    handler: s => controlled(s, driver => run(s, step => observation(s, driver, step))) };
};
const at = (value: unknown): number => {
  const result = Date.parse(String(value)); expect(Number.isFinite(result), 'Real event timestamp required').toBe(true); return result;
};
function increasing(delays: number[], cap: number, initial?: number): void {
  need(delays?.length >= 3, 'capture at least three measured retry delays');
  if (initial !== undefined) expect(delays[0]).toBe(initial);
  for (let i = 0; i < delays.length; i++) {
    expect(delays[i]).toBeGreaterThan(0); expect(delays[i]).toBeLessThanOrEqual(cap);
    if (i && initial !== undefined) expect(delays[i]).toBe(Math.min(delays[i - 1] * 2, cap));
    else if (i) expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
  }
  expect(delays.some((delay, i) => i > 0 && delay > delays[i - 1]), 'Observe increasing backoff before the cap').toBe(true);
  // Cap is a configured scheduler decision; waiting ten minutes is unnecessary.
}
async function versions(s: Scenario, label = 'PostgreSQL versions'): Promise<Row[]> {
  const rows = await postgres().caseQuery(s.source, label, s.identity, s.fixture);
  need(rows.length, 'source SQL returned no prepared raw versions');
  s.api.evidence.oracle[label] = { versionCount: rows.length,
    ingestedCount: rows.filter(r => r.ingested_utc).length };
  return rows;
}
function imported(rows: Row[], externalIds: string[]): void {
  need(externalIds?.length, 'prepare concrete external IDs for the imported controls');
  for (const id of externalIds) expect(rows.some(r => r.external_id === id && r.ingested_utc), 'Each prepared control was ingested').toBe(true);
}
async function phrases(s: Scenario): Promise<void> {
  need(s.fixture.controlPhrases?.length, 'supply exact distinct fixture control phrases');
  const turn = await s.ask(0);
  for (const phrase of s.fixture.controlPhrases) expect(turn.answer.includes(phrase), 'Recovered answer contains every exact control phrase').toBe(true);
}

register('O05-59', async (s, observe) => {
  for (const restart of [false, true]) {
    const broken = await observe(restart ? 'imap-kill-prefix-restart-arm' : 'imap-kill-prefix');
    need(broken.prefixExternalIds?.length && broken.deadSessionId && broken.checkpointEvidence,
      'capture ingested prefix, dead session and checkpoint trace');
    imported(await versions(s), broken.prefixExternalIds);
    expect(broken.requestsAfterAbort.filter((r: Row) => r.sessionId === broken.deadSessionId)).toEqual([]);
    const resumed = await observe(restart ? 'imap-restore-restart-and-drain' : 'imap-restore-and-drain');
    expect(resumed.usedSessionIds.every((id: string) => id !== broken.deadSessionId)).toBe(true);
    expect(resumed.resumeCheckpointPhase).toBe('safe-prefix');
    if (restart) expect(at(resumed.hostRestartedAtUtc)).toBeLessThan(at(resumed.drainedAtUtc));
    imported(await versions(s), s.fixture.externalIds);
    await phrases(s);
  }
});

register('O05-61', async (s, observe) => {
  for (const restart of [false, true]) {
    const failed = await observe(restart ? 'filesystem-fail-and-graceful-restart' : 'filesystem-fail-after-mint');
    const before = await versions(s);
    const pending = before.filter(r => r.external_id === s.fixture.failExternalId && !r.ingested_utc);
    need(pending.length, 'FAIL must have a minted but un-ingested version during the fault');
    expect(failed.hashBefore).toBe(failed.hashAfter); need(failed.hashBefore, 'real unchanged file hash required');
    expect(failed.hashSkippedRetryCount).toBe(0); increasing(failed.scheduledRetryDelaysSeconds, 600);
    expect(failed.ingestionFailureDelayCapSeconds).toBe(600);
    if (restart) {
      expect(failed.shutdownMode).toBe('graceful');
      expect(failed.reloadedFailedIngestFiles).toContain(s.fixture.failExternalId);
      expect(at(failed.reloadedAtUtc)).toBeGreaterThan(at(failed.hostExitedAtUtc));
    }
    const recovered = await observe('filesystem-restore-without-edit-and-drain');
    expect(recovered.hashBefore).toBe(failed.hashBefore); expect(recovered.hashAfter).toBe(failed.hashBefore);
    imported(await versions(s), [s.fixture.failExternalId, s.fixture.goodExternalId]);
    await phrases(s);
  }
});

register('O05-62', async (s, observe) => {
  const minted = await observe('filesystem-delay-after-mint');
  const pending = await versions(s);
  need(pending.some(r => r.external_id === s.fixture.externalId && !r.ingested_utc), 'observe pending mint before graceful stop');
  const stop = await observe('filesystem-graceful-stop-release-and-restart');
  expect(stop.shutdownMode).toBe('graceful'); expect(stop.ingestionCancelled).toBe(false);
  expect(at(minted.mintedAtUtc)).toBeLessThanOrEqual(at(stop.stopRequestedAtUtc));
  expect(at(stop.stopRequestedAtUtc)).toBeLessThanOrEqual(at(stop.delayReleasedAtUtc));
  expect(at(stop.delayReleasedAtUtc)).toBeLessThanOrEqual(at(stop.ingestedAtUtc));
  expect(at(stop.ingestedAtUtc)).toBeLessThan(at(stop.hostExitedAtUtc));
  expect(at(stop.delayReleasedAtUtc)).toBeLessThan(at(stop.shutdownDeadlineUtc));
  const rows = await versions(s); imported(rows, [s.fixture.externalId]);
  expect(rows.some(r => r.external_id === s.fixture.externalId && at(r.ingested_utc) < at(stop.hostExitedAtUtc))).toBe(true);
  await phrases(s);
});

register('O05-66', async (s, observe) => {
  const fallback = await observe('calendar-expire-token-and-two-polls');
  need(fallback.requests?.length >= 4, 'provider trace needs expired request, fallback and two subsequent polls');
  expect(fallback.requests.map((r: Row) => [r.mode, r.status])).toEqual([
    ['incremental', 410], ['full', 200], ['incremental', 200], ['incremental', 200]
  ]);
  expect(fallback.replacementTokenObtained).toBe(true); // Never attach opaque tokens.
  imported(await versions(s, 'PostgreSQL event versions'), s.fixture.currentExternalIds);
  const changed = await observe('calendar-expand-backfill-and-sync');
  expect(changed.windowBefore).not.toEqual(changed.windowAfter);
  expect(changed.requests[0].mode).toBe('full');
  imported(await versions(s, 'PostgreSQL event versions'), [s.fixture.oldExternalId]); await phrases(s);
});

register('O05-67', async (s, observe) => {
  const prefix = await observe('calendar-fail-after-prefix');
  need(prefix.prefixExternalIds?.length && prefix.checkpointEvidence, 'real successful-prefix checkpoint required');
  const before = await versions(s, 'PostgreSQL event versions'); imported(before, prefix.prefixExternalIds);
  const retry = await observe('calendar-edit-prefix-graceful-restart-and-drain');
  expect(retry.shutdownMode).toBe('graceful'); expect(retry.prefixReplayLoopCount).toBe(0);
  expect(at(retry.editedAtUtc)).toBeLessThan(at(retry.restartedAtUtc));
  const after = await versions(s, 'PostgreSQL event versions');
  imported(after, [s.fixture.editedExternalId, s.fixture.failedExternalId]);
  const maximum = (rows: Row[]) => Math.max(...rows.filter(r => r.external_id === s.fixture.editedExternalId).map(r => Number(r.version_n)));
  expect(maximum(after)).toBeGreaterThan(maximum(before)); await phrases(s);
});

register('O05-71', async (s, observe) => {
  const poison = await observe('drive-poison-five-counted-polls');
  need(poison.polls?.length === 5, 'observe five text-success counted polls');
  for (let i = 0; i < poison.polls.length; i++) {
    const poll = poison.polls[i];
    expect(poll.textSuccessExternalIds).toEqual(expect.arrayContaining([s.fixture.bExternalId, s.fixture.cExternalId]));
    expect(poll.aChargedFailures).toBe(i + 1); expect(poll.aWarningCount).toBe(1);
    expect(poll.mediaOnlySuccessCharged).toBe(false);
  }
  const abandoned = await observe('drive-poll-after-abandon-and-edit');
  expect(abandoned.aAttemptsBeforeEdit).toBe(0); expect(abandoned.aAttemptsAfterEdit).toBeGreaterThan(0);
  imported(await versions(s, 'PostgreSQL Drive versions'), [s.fixture.bExternalId, s.fixture.cExternalId]);
  const outage = await observe('drive-fresh-global-outage-more-than-five-polls');
  need(outage.polls?.length > 5, 'fresh global-outage fixture needs more than five polls');
  for (const poll of outage.polls) {
    expect(poll.textSuccessExternalIds).toEqual([]); expect(poll.chargedFailures).toBe(0);
    expect(poll.cursorAdvancedBeyondFailedText).toBe(false);
  }
  const recovered = await observe('drive-restore-without-edit-and-drain');
  expect(recovered.filesEdited).toEqual([]);
  imported(await versions(s, 'PostgreSQL Drive versions'), recovered.externalIds);
  const pg = await observe('drive-postgres-outage-aborts-pass');
  expect(pg.currentPassAborted).toBe(true); expect(pg.followingFileCharges).toBe(0);
});

register('O05-74', async (s, observe) => {
  for (const status of [503, 429]) {
    const transient = await observe(`rest-page2-${status}-retry-and-drain`);
    expect(transient.requests.map((r: Row) => [r.page, r.status])).toEqual([[1, 200], [2, status], [2, 200], [3, 200]]);
    const delay = (at(transient.requests[2].atUtc) - at(transient.requests[1].atUtc)) / 1000;
    expect(transient.scheduledRetrySeconds).toBe(Math.min(30, transient.retryAfterSeconds));
    expect(delay).toBeGreaterThanOrEqual(transient.scheduledRetrySeconds - 0.2);
    expect(transient.completedRunSummaryCountByShard.every((n: number) => n === 1)).toBe(true);
    expect(transient.informationItemOrPageLines).toBe(0);
    imported(await versions(s), transient.page3ExternalIds);
  }
  for (const status of [401, 404]) {
    const terminal = await observe(`rest-terminal-${status}`);
    expect(terminal.requests.filter((r: Row) => r.page === terminal.failedPage)).toHaveLength(1);
    expect(terminal.requests.find((r: Row) => r.page === terminal.failedPage).status).toBe(status);
  }
  const exhausted = await observe('rest-exhaust-retries-and-next-poll');
  expect(exhausted.failedPageRequests).toHaveLength(4); // Initial request plus up to three retries.
  expect(exhausted.failedPageRequests.every((r: Row) => [429, 503].includes(r.status))).toBe(true);
  expect(exhausted.passAborted).toBe(true); expect(exhausted.nextPollRequests[0].page).toBe(1);
});

register('O05-75', async (s, observe) => {
  need(s.fixture.workItemId && Number.isInteger(s.fixture.baselineAttempts), 'prepare signed real work item and baseline attempts');
  const read = async () => {
    const rows = await postgres().caseQuery(s.source, 'PostgreSQL target work item', s.identity, s.fixture);
    expect(rows.filter(r => r.__statement === 1)).toEqual([]);
    need(rows.some(r => r.__statement === 0 && r.work_item_id === s.fixture.workItemId), 'signed target item is absent');
    return rows.filter(r => r.__statement === 0);
  };
  await read();
  for (const fault of ['neo4j', 'provider-429', 'provider-503']) {
    const during = await observe(`work-item-${fault}-release`);
    if (fault === 'neo4j') expect(during.outageDurationSeconds).toBeGreaterThanOrEqual(60);
    else expect(during.neo4jOnline).toBe(true);
    need(during.snapshots?.length >= 2, 'observe actual pending releases separately from claimed snapshots');
    for (const snapshot of during.snapshots) {
      expect(snapshot.workItemId).toBe(s.fixture.workItemId); expect(snapshot.dlqCount).toBe(0);
      expect(snapshot.attempts).toBe(s.fixture.baselineAttempts + (snapshot.status === 'claimed' ? 1 : 0));
      expect(['pending', 'claimed']).toContain(snapshot.status);
    }
    expect(during.snapshots.some((r: Row) => r.status === 'pending')).toBe(true);
    increasing(during.scheduledRetryDelaysSeconds, 300, 10); expect(during.retryDelayCapSeconds).toBe(300);
    expect(during.firstWarningTraceCount).toBe(1); expect(during.repeatedWarningTraceCount).toBe(0);
    await read();
    const recovery = await observe(`work-item-${fault}-restore-and-complete`);
    expect(recovery.workItemId).toBe(s.fixture.workItemId);
    const rows = await read(); expect(rows[0].completed_at).toBeTruthy();
    // Each following arm must prepare another normal, signed item; never rewrite queue rows.
    if (fault !== 'provider-503') {
      const next = await observe('work-item-prepare-next-signed-item');
      need(next.workItemId && Number.isInteger(next.baselineAttempts), 'next signed fixture item is required');
      s.fixture.workItemId = next.workItemId; s.fixture.baselineAttempts = next.baselineAttempts;
    }
  }
});

register('O05-79', async (s, observe) => {
  const validate = (report: Row) => {
    need(report.loops?.length, 'real per-loop log signatures and cycle counts required');
    for (const loop of report.loops) {
      expect(loop.failedCycles).toBeGreaterThan(2); need(loop.signatures?.length, 'exception signatures required');
      for (const signature of loop.signatures) {
        expect(signature.traceCount).toBe(1); expect(signature.repeatedTraceCount).toBe(0);
        expect(signature.repeatedSingleLines).toBeGreaterThan(0);
        expect(signature.linesHaveCountAndCause).toBe(true);
      }
      expect(loop.recoveryCount).toBe(1); expect(loop.healthyCycleFalseRecoveryCount).toBe(0);
      expect(at(loop.recoveryAtUtc)).toBeGreaterThan(at(loop.firstFailureAtUtc));
    }
    expect(report.efInformationDuplicateTraces).toBe(0);
  };
  const first = await observe('workers-postgres-outage-and-recovery'); validate(first);
  const required = ['scheduler', 'lease', 'reaper', 'heartbeat', 'retention', 'audit-webhook'];
  expect(first.loops.map((r: Row) => r.name)).toEqual(expect.arrayContaining(required));
  const second = await observe('workers-second-postgres-outage-and-recovery'); validate(second);
  expect(at(second.outageStartedAtUtc)).toBeGreaterThan(Math.max(...first.loops.map((r: Row) => at(r.recoveryAtUtc))));
  const graph = await observe('workers-neo4j-outage-and-recovery'); validate(graph);
  expect(graph.loops.map((r: Row) => r.name)).toEqual(expect.arrayContaining(['entity-synthesis', 'relationship-reconcile']));
  expect([...first.prefixes, ...graph.prefixes]).toEqual(expect.arrayContaining([
    'Audit webhook push failed', 'Entity synthesis enqueue cycle failed', 'Connector relationship reconcile cycle failed'
  ]));
});
