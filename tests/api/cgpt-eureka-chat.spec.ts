import { test, expect } from '../testLogger';
import { ChatRequestPayload } from '../../src/api/models/chat';
import { ExternalAuthenticatedChatRepository } from '../../src/testing/repositories/ExternalAuthenticatedChatRepository';
import { TestCaseRepository } from '../../src/testing/repositories/TestCaseRepository';
import { CgptEurekaChatEnvironmentService } from '../../src/testing/services/CgptEurekaChatEnvironmentService';
import { CgptEurekaChatPresentationLogService } from '../../src/testing/services/CgptEurekaChatPresentationLogService';
import { CgptEurekaLmStudioValidationService } from '../../src/testing/services/CgptEurekaLmStudioValidationService';
import { TestInfoAttachmentService } from '../../src/testing/services/TestInfoAttachmentService';

const config = new CgptEurekaChatEnvironmentService().load();
const cases = new TestCaseRepository().getEurekaAiSearchCases();
const presentationLogService = new CgptEurekaChatPresentationLogService();

test.describe('CGPT Eureka chat answer quality with external user auth', {
  tag: ['@cgpt', '@eureka', '@external-chat', '@lm-studio']
}, () => {
  for (const tc of cases) {
    test(`${tc.caseId} - ${tc.question}`, async ({ request }, testInfo) => {
      const chatRepo = new ExternalAuthenticatedChatRepository(request, {
        apiBaseUrl: config.apiBaseUrl,
        auth: config.auth
      });
      const attachmentService = new TestInfoAttachmentService(testInfo);
      const lmStudioValidationService = new CgptEurekaLmStudioValidationService(
        request,
        config.lmStudio,
        attachmentService
      );
      const payload: ChatRequestPayload = {
        query: tc.question,
        model: 'claude-haiku-4-5-20251001',
        includeAnswerLog: true
      };

      console.info(`--- Test start: ${tc.caseId}`);
      console.info(`Auth role: ${config.auth.role}`);
      console.info(`Question: ${payload.query}`);
      console.info(`Expected result: ${tc.expectedResult}`);

      const validationErrors: string[] = [];
      let answer = '';
      let citationsCount = 0;
      let retrievalTotalDataItems = 0;
      let retrievalTotalChunks = 0;
      let lmStudioVerdict: 'correct' | 'incorrect' | 'not-run' = 'not-run';
      let lmStudioReason = 'LM Studio validation was not run.';

      const responseRaw = await test.step('Send external chat request', async () =>
        chatRepo.sendChatRaw(payload)
      );

      if (!responseRaw.ok()) {
        const responseText = await responseRaw.text();
        validationErrors.push(
          `POST /chat failed for external role=${config.auth.role}, status=${responseRaw.status()}: ${responseText}`
        );
      }

      const parsed = await test.step('Parse chat response', async () => {
        if (!responseRaw.ok()) {
          return { body: null, errors: [] };
        }

        return chatRepo.parseChatResponse(responseRaw);
      });
      validationErrors.push(...parsed.errors);

      if (parsed.body) {
        answer = parsed.body.answer ?? '';
        citationsCount = parsed.body.citations?.length ?? 0;
        retrievalTotalDataItems = parsed.body.answerLog?.retrieval?.totalDataItems ?? 0;
        retrievalTotalChunks = parsed.body.answerLog?.retrieval?.totalChunks ?? 0;

        console.info('--- Response received');
        console.info(`Answer: ${answer}`);
        console.info(`Citations count: ${citationsCount}`);
        console.info(
          `AnswerLog retrieval: totalDataItems=${retrievalTotalDataItems}, totalChunks=${retrievalTotalChunks}`
        );

        const lmStudioResult = await test.step('LM Studio expected-answer validation', async () =>
          lmStudioValidationService.validate(tc, answer)
        );
        lmStudioVerdict = lmStudioResult.verdict;
        lmStudioReason = lmStudioResult.reason;
        validationErrors.push(...lmStudioResult.errors);
      } else {
        validationErrors.push('Chat response body was not parsed.');
      }

      await test.step('Final verdict', async () => {
        const finalVerdict = presentationLogService.buildFinalVerdict(validationErrors);
        await presentationLogService.appendCaseResult({
          caseId: tc.caseId,
          question: tc.question,
          expectedResult: tc.expectedResult,
          authRole: config.auth.role,
          answer,
          citationsCount,
          retrieval: {
            totalDataItems: retrievalTotalDataItems,
            totalChunks: retrievalTotalChunks
          },
          lmStudioVerdict,
          lmStudioReason,
          finalErrors: validationErrors,
          finalVerdict
        });

        if (validationErrors.length > 0) {
          await attachmentService.attachText(
            `${tc.caseId}-validation-errors`,
            validationErrors.map((error) => `- ${error}`).join('\n')
          );
        }

        expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
      });

      console.info(`--- Test end: ${tc.caseId}`);
    });
  }
});
