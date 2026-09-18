import { test, expect } from '../testLogger';
import {
  DesktopChatTarget,
  DesktopChatWindowResult,
  WindowsDesktopChatClient
} from '../../src/testing/desktop/WindowsDesktopChatClient';

const QUESTION =
  'Search Gmail, Google Drive, and Slack and create Daniel Cooper’s latest Berlin itinerary for October 13 and October 16, including his conference presentation, client meeting, transportation, and return flight. Use the most recent information if any details conflict between the sources.';

const TARGETS: DesktopChatTarget[] = [
  {
    displayName: 'Claude',
    processName: 'claude'
  },
  {
    displayName: 'ChatGPT',
    processName: 'ChatGPT'
  }
];

test.describe('Prepared desktop chats', { tag: ['@desktop-ui', '@smoke'] }, () => {
  test.describe.configure({ mode: 'serial' });

  test.skip(process.platform !== 'win32', 'Desktop chat automation requires Windows.');
  test.skip(Boolean(process.env.CI), 'Desktop chat automation is intended for prepared local runs only.');

  test('DUI-01 restores Claude then ChatGPT and inserts the connector question', async ({}, testInfo) => {
    const client = new WindowsDesktopChatClient();
    const results: DesktopChatWindowResult[] = [];

    for (const target of TARGETS) {
      const result = await test.step(`Restore ${target.displayName} and insert the question`, () =>
        client.insertQuestion(target, QUESTION)
      );

      results.push(result);
      expect(result.processName.toLowerCase()).toBe(target.processName.toLowerCase());
      expect(result.focusStrategy).toMatch(/^(uia|uia-tab|coordinate-fallback)$/);
      expect(result.inputStrategy).toMatch(/^(uia-value|clipboard-wsh-sendkeys)$/);
      expect(result.inserted).toBe(true);
      expect(result.verified).toBe(true);
    }

    await testInfo.attach('desktop-chat-window-results', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json'
    });

    expect(results.map((result) => result.processName.toLowerCase())).toEqual([
      'claude',
      'chatgpt'
    ]);
  });
});
