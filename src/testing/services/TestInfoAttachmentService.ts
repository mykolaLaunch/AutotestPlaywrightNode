import { TestInfo } from '@playwright/test';

export class TestInfoAttachmentService {
  constructor(private readonly testInfo: TestInfo) {}

  public async attachText(name: string, body: string): Promise<void> {
    await this.testInfo.attach(name, {
      body,
      contentType: 'text/plain'
    });
  }
}
