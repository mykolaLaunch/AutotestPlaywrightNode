import fs from 'fs';
import path from 'path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult
} from '@playwright/test/reporter';

const CONNECTOR_SPECS = new Map<string, string>([
  ['tests/api/admin-health-connectors.spec.ts', 'Admin health/connectors'],
  ['tests/api/google_calendar_tests.spec.ts', 'Google Calendar'],
  ['tests/api/slack_tests.spec.ts', 'Slack'],
  ['tests/api/local_files_tests.spec.ts', 'Local files'],
  ['tests/api/google_drive_tests.spec.ts', 'Google Drive'],
  ['tests/api/gmail_tests.spec.ts', 'Gmail']
]);

const DEFAULT_REPORT_PATH = 'artifacts/reports/connectors-slack-report.md';
const MAX_REASON_LENGTH = 500;

type ConnectorTestStatus = 'passed' | 'failed';

export default class ConnectorSlackReporter implements Reporter {
  private reportPath = '';
  private enabled = false;
  private passed = 0;
  private failed = 0;

  onBegin(_config: FullConfig, suite: Suite): void {
    this.enabled = suite
      .allTests()
      .some((test) => test.expectedStatus !== 'skipped' && this.connectorName(test) !== undefined);

    if (!this.enabled) {
      return;
    }

    this.reportPath = path.resolve(
      process.cwd(),
      process.env.CONNECTOR_SLACK_REPORT ?? DEFAULT_REPORT_PATH
    );
    fs.mkdirSync(path.dirname(this.reportPath), { recursive: true });
    this.redactExistingReport();

    const timestamp = new Date().toISOString();
    this.append(`\n*Connector tests — ${timestamp}*\n`);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (!this.enabled || result.status === 'skipped') {
      return;
    }

    const connector = this.connectorName(test);
    if (!connector) {
      return;
    }

    const status: ConnectorTestStatus = result.status === 'passed' ? 'passed' : 'failed';
    const icon = status === 'passed' ? '✅' : '❌';
    const title = this.singleLine(test.title);

    if (status === 'passed') {
      this.passed += 1;
      this.append(`${icon} *${connector}* — ${title}\n`);
      return;
    }

    this.failed += 1;
    const reason = this.failureReason(result);
    this.append(`${icon} *${connector}* — ${title}\n   ↳ ${reason}\n`);
  }

  onEnd(_result: FullResult): void {
    if (!this.enabled) {
      return;
    }

    this.append(`*Summary:* ✅ ${this.passed} | ❌ ${this.failed}\n`);
  }

  private connectorName(test: TestCase): string | undefined {
    const normalizedFile = test.location.file.replace(/\\/g, '/').toLowerCase();

    for (const [spec, connector] of CONNECTOR_SPECS) {
      if (normalizedFile.endsWith(spec.toLowerCase())) {
        return connector;
      }
    }

    return undefined;
  }

  private failureReason(result: TestResult): string {
    const error = result.error ?? result.errors[0];
    const rawReason = error?.message ?? error?.value ?? `Playwright status: ${result.status}`;
    const normalizedReason = this.singleLine(
      this.redactSecrets(rawReason).replace(/\u001b\[[0-9;]*m/g, '')
    );

    if (normalizedReason.length <= MAX_REASON_LENGTH) {
      return normalizedReason;
    }

    return `${normalizedReason.slice(0, MAX_REASON_LENGTH - 1)}…`;
  }

  private singleLine(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
  }

  private redactExistingReport(): void {
    if (!fs.existsSync(this.reportPath)) {
      return;
    }

    const current = fs.readFileSync(this.reportPath, 'utf8');
    const redacted = this.redactSecrets(current);
    if (redacted !== current) {
      fs.writeFileSync(this.reportPath, redacted, 'utf8');
    }
  }

  private redactSecrets(value: string): string {
    return value.replace(
      /(\bAuthorization:\s*Bearer\s+)[^\s]+/gi,
      '$1[REDACTED]'
    );
  }

  private append(content: string): void {
    fs.appendFileSync(this.reportPath, content, 'utf8');
  }
}
