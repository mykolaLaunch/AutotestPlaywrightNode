import { execFile } from 'node:child_process';
import path from 'node:path';

export type DesktopChatTarget = {
  displayName: string;
  processName: string;
};

export type DesktopChatWindowResult = {
  processName: string;
  processId: number;
  title: string;
  wasVisible: boolean;
  wasMinimized: boolean;
  focusStrategy?: 'uia' | 'uia-tab' | 'coordinate-fallback';
  inputStrategy?: 'uia-value' | 'clipboard-wsh-sendkeys';
  focusedControlName?: string | null;
  focusedControlType?: string | null;
  inserted: boolean;
  verified?: boolean;
};

const HELPER_PATH = path.resolve(
  process.cwd(),
  'scripts',
  'desktop-ui',
  'insert-chat-question.ps1'
);

export class WindowsDesktopChatClient {
  public async insertQuestion(
    target: DesktopChatTarget,
    question: string
  ): Promise<DesktopChatWindowResult> {
    if (process.platform !== 'win32') {
      throw new Error('Windows desktop chat automation can only run on Windows.');
    }

    if (question.trim().length === 0) {
      throw new Error('Desktop chat question must not be empty.');
    }

    const textBase64 = Buffer.from(question, 'utf8').toString('base64');
    const stdout = await this.runHelper([
      '-ProcessName',
      target.processName,
      '-TextBase64',
      textBase64
    ]);

    return this.parseResult(target, stdout);
  }

  private runHelper(helperArguments: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        [
          '-NoLogo',
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-STA',
          '-File',
          HELPER_PATH,
          ...helperArguments
        ],
        {
          windowsHide: true,
          timeout: 20_000,
          maxBuffer: 1024 * 1024
        },
        (error, stdout, stderr) => {
          if (error) {
            reject(
              new Error(
                `Desktop chat helper failed: ${stderr.trim() || stdout.trim() || error.message}`,
                { cause: error }
              )
            );
            return;
          }

          resolve(stdout.trim());
        }
      );
    });
  }

  private parseResult(target: DesktopChatTarget, stdout: string): DesktopChatWindowResult {
    try {
      return JSON.parse(stdout) as DesktopChatWindowResult;
    } catch (error) {
      throw new Error(
        `${target.displayName} desktop helper returned invalid JSON: ${stdout || '<empty>'}`,
        { cause: error }
      );
    }
  }
}
