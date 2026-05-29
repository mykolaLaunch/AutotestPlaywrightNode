import { test as base, expect } from '@playwright/test';

type LoggerFixture = {
  attachConsole: void;
};

export const test = base.extend<LoggerFixture>({
  attachConsole: [
    async ({}, use, testInfo) => {
      const stdoutLines: string[] = [];
      const stderrLines: string[] = [];

      const capture = (args: unknown[]) => args.map((arg) => String(arg)).join(' ');

      const originalLog = console.log;
      const originalInfo = console.info;
      const originalWarn = console.warn;
      const originalError = console.error;

      console.log = (...args: unknown[]) => {
        stdoutLines.push(capture(args));
        process.stdout.write(`${capture(args)}\n`);
      };
      console.info = (...args: unknown[]) => {
        stdoutLines.push(capture(args));
        process.stdout.write(`${capture(args)}\n`);
      };
      console.warn = (...args: unknown[]) => {
        stdoutLines.push(capture(args));
        process.stdout.write(`${capture(args)}\n`);
      };
      console.error = (...args: unknown[]) => {
        stderrLines.push(capture(args));
        process.stderr.write(`${capture(args)}\n`);
      };

      try {
        await use();
      } finally {
        console.log = originalLog;
        console.info = originalInfo;
        console.warn = originalWarn;
        console.error = originalError;

        const merged = [...stdoutLines, ...stderrLines];
        if (merged.length > 0) {
          testInfo.attach('console', {
            body: merged.join('\n'),
            contentType: 'text/plain'
          });
        }
        if (stdoutLines.length > 0) {
          testInfo.attach('console_stdout', {
            body: stdoutLines.join('\n'),
            contentType: 'text/plain'
          });
        }
        if (stderrLines.length > 0) {
          testInfo.attach('console_stderr', {
            body: stderrLines.join('\n'),
            contentType: 'text/plain'
          });
        }
      }
    },
    { auto: true }
  ]
});

export { expect };
