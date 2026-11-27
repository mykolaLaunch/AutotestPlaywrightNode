import { promises as fs } from 'node:fs';
import path from 'node:path';

export type ChatTimingTarget = 'Matanga' | 'ChatGPT' | 'Claude';

export type ChatTimingMeasurement = {
  target: ChatTimingTarget;
  transport: 'api' | 'desktop-ui';
  startedAtUtc: string;
  completedAtUtc: string;
  responseMs: number;
};

export type ChatTimingCaseResult = {
  caseId: string;
  question: string;
  expectedResult: string;
  timings: ChatTimingMeasurement[];
  error?: string;
};

const TARGETS: ChatTimingTarget[] = ['Matanga', 'ChatGPT', 'Claude'];

const formatSeconds = (milliseconds: number): string => (milliseconds / 1000).toFixed(2);

const percentile = (sortedValues: number[], fraction: number): number =>
  sortedValues[Math.ceil(sortedValues.length * fraction) - 1];

export class ChatTimingBenchmarkLogService {
  private readonly caseLogPath: string;
  private readonly summaryPath: string;
  private readonly results: ChatTimingCaseResult[] = [];

  constructor(logDir: string) {
    const runId = new Date().toISOString().replace(/[:.]/g, '-');
    this.caseLogPath = path.join(logDir, `compare-with-c-${runId}-cases.jsonl`);
    this.summaryPath = path.join(logDir, `compare-with-c-${runId}-summary.md`);
  }

  public getCaseLogPath(): string {
    return this.caseLogPath;
  }

  public getSummaryPath(): string {
    return this.summaryPath;
  }

  public async appendCase(result: ChatTimingCaseResult): Promise<void> {
    await fs.mkdir(path.dirname(this.caseLogPath), { recursive: true });
    await fs.appendFile(this.caseLogPath, `${JSON.stringify(result)}\n`, 'utf8');
    this.results.push(result);
  }

  public async writeSummary(requestedCases: number, runError?: string): Promise<void> {
    await fs.mkdir(path.dirname(this.summaryPath), { recursive: true });
    const stoppedEarly = Boolean(runError) || this.results.length < requestedCases;
    const errorCount = this.results.filter((result) => Boolean(result.error)).length;
    const rows = TARGETS.map((target) => {
      const values = this.results
        .flatMap((result) => result.timings)
        .filter((timing) => timing.target === target)
        .map((timing) => timing.responseMs)
        .sort((left, right) => left - right);
      if (values.length === 0) {
        return `| ${target} | 0 | — | — | — | — |`;
      }

      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const middle = Math.floor(values.length / 2);
      const median =
        values.length % 2 === 0 ? (values[middle - 1] + values[middle]) / 2 : values[middle];
      return `| ${target} | ${values.length} | ${formatSeconds(mean)} | ${formatSeconds(median)} | ${formatSeconds(percentile(values, 0.9))} | ${formatSeconds(values.reduce((sum, value) => sum + value, 0))} |`;
    });

    const caseRows = this.results.map((result) => {
      const timingFor = (target: ChatTimingTarget): string => {
        const measurement = result.timings.find((timing) => timing.target === target);
        return measurement ? formatSeconds(measurement.responseMs) : '—';
      };
      return `| ${result.caseId} | ${timingFor('Matanga')} | ${timingFor('ChatGPT')} | ${timingFor('Claude')} | ${result.error ? 'Error' : 'Completed'} |`;
    });

    const summary = [
      '# Compare with C — response timing',
      '',
      `Requested cases: ${requestedCases}`,
      `Logged cases: ${this.results.length}`,
      `Run status: ${stoppedEarly ? 'Stopped early' : errorCount ? 'Completed with errors' : 'Completed'}`,
      `Cases with errors: ${errorCount}`,
      ...(runError ? [`Run error: ${runError.replace(/\r?\n/g, ' ')}`] : []),
      `Case log: ${this.caseLogPath}`,
      '',
      'Durations are seconds from API submission to parsed response, or from desktop Send to confirmed Stop disappearance.',
      '',
      '| Target | Count | Mean (s) | Median (s) | P90 (s) | Total (s) |',
      '|---|---:|---:|---:|---:|---:|',
      ...rows,
      '',
      '| Case ID | Matanga (s) | ChatGPT (s) | Claude (s) | Status |',
      '|---|---:|---:|---:|---:|',
      ...caseRows,
      ''
    ].join('\n');

    await fs.writeFile(this.summaryPath, summary, 'utf8');
  }
}
