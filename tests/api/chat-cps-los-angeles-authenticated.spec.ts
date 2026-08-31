import { test, expect } from '../testLogger';
import { ChatRequestPayload } from '../../src/api/models/chat';
import { AuthenticatedChatRepository } from '../../src/testing/repositories/AuthenticatedChatRepository';
import { TestCaseRepository } from '../../src/testing/repositories/TestCaseRepository';
import {
  CpsChatPresentationLogService,
  CpsLmStudioStatus
} from '../../src/testing/services/CpsChatPresentationLogService';
import { CpsChatQualityEnvironmentService } from '../../src/testing/services/CpsChatQualityEnvironmentService';
import { CpsLmStudioFallbackValidationService } from '../../src/testing/services/CpsLmStudioFallbackValidationService';
import { ExpectedAnswerLmStudioValidationService } from '../../src/testing/services/ExpectedAnswerLmStudioValidationService';
import { TestInfoAttachmentService } from '../../src/testing/services/TestInfoAttachmentService';
import { CitationsValidator } from '../../src/testing/validators/CitationsValidator';
import { CpsLosAngelesAnswerValidator } from '../../src/testing/validators/CpsLosAngelesAnswerValidator';

const config = new CpsChatQualityEnvironmentService().load();
const cases = new TestCaseRepository().getCpsLosAngelesCases();
const expectedAnswerCases = new TestCaseRepository().getMatangaLosAngelesExpectedAnswerCases();
const answerValidator = new CpsLosAngelesAnswerValidator();
const citationsValidator = new CitationsValidator();
const presentationLogService = new CpsChatPresentationLogService();

test.describe('CPS Los Angeles workbook chat quality with ChatWrite auth', () => {
  for (const tc of cases) {
    test.skip(`${tc.id} - ${tc.title}`, async ({ request }, testInfo) => {
      const chatRepo = new AuthenticatedChatRepository(request, {
        apiBaseUrl: config.apiBaseUrl,
        role: config.chatAuthRole
      });
      const attachmentService = new TestInfoAttachmentService(testInfo);
      const lmStudioFallbackService = new CpsLmStudioFallbackValidationService(
        request,
        config.lmStudio,
        attachmentService
      );
      const payload: ChatRequestPayload = {
        query: tc.question,
        model: 'claude-haiku-4-5-20251001',
        includeAnswerLog: true
      };

      console.info(`--- Test start: ${tc.id}`);
      console.info(`Auth role: ${config.chatAuthRole}`);
      console.info(`Question: ${payload.query}`);
      console.info(`Minimum matched facts: ${tc.minimumMatches}/${tc.expectedFacts.length}`);
      console.info(`Known facts for LM Studio: ${tc.knownFacts?.length ?? 0}`);

      const validationErrors: string[] = [];
      let answer = '';
      let citationsCount = 0;
      let retrievalTotalDataItems = 0;
      let retrievalTotalChunks = 0;
      let ruleValidationErrors: string[] = [];
      let lmStudioVerdict: CpsLmStudioStatus = 'not-run';
      let lmStudioReason = 'LM Studio fallback was not run.';

      const responseRaw = await test.step('Send chat request', async () =>
        chatRepo.sendChatRaw(payload)
      );

      if (!responseRaw.ok()) {
        const responseText = await responseRaw.text();
        validationErrors.push(
          `POST /chat failed for role=${config.chatAuthRole}, status=${responseRaw.status()}: ${responseText}`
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

        const ruleValidation = await test.step('Rule-based answer validation', async () =>
          answerValidator.validate(answer, tc)
        );
        ruleValidationErrors = ruleValidation.errors;

        if (ruleValidationErrors.length > 0) {
          const fallbackResult = await test.step('LM Studio fallback validation', async () =>
            lmStudioFallbackService.validate(tc, answer, ruleValidationErrors)
          );
          lmStudioVerdict = fallbackResult.verdict;
          lmStudioReason = fallbackResult.reason;
          validationErrors.push(...fallbackResult.errors);
        } else {
          lmStudioVerdict = 'not-needed';
          lmStudioReason = 'Rule-based answer validation passed; LM Studio fallback was not needed.';
        }
      } else {
        validationErrors.push('Chat response body was not parsed.');
      }

      await test.step('Final verdict', async () => {
        const finalVerdict = presentationLogService.buildFinalVerdict(validationErrors);
        await presentationLogService.appendCaseResult({
          caseId: tc.id,
          title: tc.title,
          question: tc.question,
          authRole: config.chatAuthRole,
          answer,
          citationsCount,
          retrieval: {
            totalDataItems: retrievalTotalDataItems,
            totalChunks: retrievalTotalChunks
          },
          ruleValidationErrors,
          lmStudioVerdict,
          lmStudioReason,
          finalErrors: validationErrors,
          finalVerdict
        });

        if (validationErrors.length > 0) {
          await attachmentService.attachText(
            `${tc.id}-validation-errors`,
            validationErrors.map((error) => `- ${error}`).join('\n')
          );
        }

        expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
      });

      console.info(`--- Test end: ${tc.id}`);
    });
  }
});

test.describe('Matanga Los Angeles workbook expected-answer quality with ChatWrite auth', () => {
  for (const tc of expectedAnswerCases) {
    test(`${tc.caseId} - ${tc.title}`, async ({ request }, testInfo) => {
      const chatRepo = new AuthenticatedChatRepository(request, {
        apiBaseUrl: config.apiBaseUrl,
        role: config.chatAuthRole
      });
      const checkedFile = 'CPS-- Los Angeles, USA 1-3 June 2026(1) (1).xlsx';
      const attachmentService = new TestInfoAttachmentService(testInfo);
      const lmStudioValidationService = new ExpectedAnswerLmStudioValidationService(
        request,
        config.lmStudio,
        attachmentService
      );
      const payload: ChatRequestPayload = {
        query: 'Using the processed CPS Los Angeles workbook - '+tc.question,
        model: 'claude-haiku-4-5-20251001',
        includeAnswerLog: true
      };

      console.info(`--- Test start: ${tc.caseId}`);
      console.info(`Auth role: ${config.chatAuthRole}`);
      console.info(`Question: ${payload.query}`);
      console.info(`Expected result: ${tc.expectedResult}`);
      if (tc.source) {
        console.info(`Source: ${tc.source}`);
      }

      const validationErrors: string[] = [];
      let answer = '';
      let lmStudioVerdict: 'correct' | 'incorrect' | 'not-run' = 'not-run';
      let lmStudioReason = 'LM Studio validation was not run.';

      const responseRaw = await test.step('Send chat request', async () =>
        chatRepo.sendChatRaw(payload)
      );

      if (!responseRaw.ok()) {
        const responseText = await responseRaw.text();
        validationErrors.push(
          `POST /chat failed for role=${config.chatAuthRole}, status=${responseRaw.status()}: ${responseText}`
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
        const body = parsed.body;
        answer = body.answer ?? '';
        console.info('--- Response received');
        console.info(`Answer: ${answer}`);
        console.info(`Checked file citation: ${checkedFile}`);

        const citationsValidation = await test.step('File-system citation validation', async () =>
          citationsValidator.validateFileSystemCitation(body, {
            titleOrSubject: checkedFile
          })
        );
        validationErrors.push(...citationsValidation.errors);

        if (citationsValidation.errors.length === 0) {
          const lmStudioResult = await test.step('LM Studio expected-answer validation', async () =>
            lmStudioValidationService.validate(tc, answer)
          );
          lmStudioVerdict = lmStudioResult.verdict;
          lmStudioReason = lmStudioResult.reason;
          validationErrors.push(...lmStudioResult.errors);
        } else {
          lmStudioReason = 'LM Studio validation skipped because response was not based on file data.';
        }
      } else {
        validationErrors.push('Chat response body was not parsed.');
      }

      await test.step('Final verdict', async () => {
        const finalVerdict = presentationLogService.buildFinalVerdict(validationErrors);
        await presentationLogService.appendExpectedAnswerCaseResult({
          caseId: tc.caseId,
          title: tc.title,
          question: tc.question,
          expectedResult: tc.expectedResult,
          source: tc.source,
          authRole: config.chatAuthRole,
          answer,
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
