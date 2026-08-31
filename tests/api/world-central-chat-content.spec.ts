import { test, expect } from '../testLogger';
import { ChatRequestPayload } from '../../src/api/models/chat';
import { WorldCentralDataItemRepository } from '../../src/neo4j/WorldCentralDataItemRepository';
import { AuthenticatedChatRepository } from '../../src/testing/repositories/AuthenticatedChatRepository';
import { ExpectedAnswerLmStudioValidationService } from '../../src/testing/services/ExpectedAnswerLmStudioValidationService';
import { TestInfoAttachmentService } from '../../src/testing/services/TestInfoAttachmentService';
import { WorldCentralChatCaseBuilder } from '../../src/testing/services/WorldCentralChatCaseBuilder';
import { CpsChatQualityEnvironmentService } from '../../src/testing/services/CpsChatQualityEnvironmentService';
import { WorldCentralChatPresentationLogService } from '../../src/testing/services/WorldCentralChatPresentationLogService';
import { WorldCentralChatValidator } from '../../src/testing/validators/WorldCentralChatValidator';
import { WORLD_CENTRAL_NEW_ENDPOINTS } from '../../src/testing/validators/WorldCentralIngestionValidator';
import { mergeResults } from '../../src/testing/validators/ValidationResult';

const config = new CpsChatQualityEnvironmentService().load();
const caseBuilder = new WorldCentralChatCaseBuilder();
const validator = new WorldCentralChatValidator();
const presentationLogService = new WorldCentralChatPresentationLogService();

test.describe('World Central chat topical content dynamic checks', {
  tag: ['@api', '@chat', '@world-central', '@content', '@lm-studio']
}, () => {
  for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
    test(`WC-CHAT-CONTENT-${endpoint} chat answers from dynamically selected World Central facts`, async ({
      request
    }, testInfo) => {
      const neo4jRepository = new WorldCentralDataItemRepository();
      const candidates = await neo4jRepository.getChatRecordCandidates(endpoint, 5);
      test.skip(
        candidates.length === 0,
        `No Neo4j world-central record with chunks is available for collectionId=${endpoint}.`
      );

      const testCase = caseBuilder.buildContentCase(endpoint, candidates[0]);
      const chatRepository = new AuthenticatedChatRepository(request, {
        apiBaseUrl: config.apiBaseUrl,
        role: config.chatAuthRole
      });
      const attachmentService = new TestInfoAttachmentService(testInfo);
      const lmStudioValidationService = new ExpectedAnswerLmStudioValidationService(
        request,
        config.lmStudio,
        attachmentService
      );
      const payload: ChatRequestPayload = {
        query: testCase.question,
        model: 'claude-haiku-4-5-20251001',
        includeAnswerLog: true
      };
      const validationErrors: string[] = [];
      let answer = '';
      let lmStudioVerdict: 'correct' | 'incorrect' | 'not-run' = 'not-run';
      let lmStudioReason = 'LM Studio validation was not run.';

      console.info(`--- Test start: ${testCase.caseId}`);
      console.info(`Auth role: ${config.chatAuthRole}`);
      console.info(`Question: ${testCase.question}`);
      console.info(`Selected externalId: ${testCase.record.externalId}`);

      await attachmentService.attachText(
        `${testCase.caseId}-selected-record`,
        JSON.stringify(testCase.record, null, 2)
      );
      await attachmentService.attachText(
        `${testCase.caseId}-expected-result`,
        testCase.expectedResult
      );

      const responseRaw = await test.step('Send content chat request', async () =>
        chatRepository.sendChatRaw(payload)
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

        return chatRepository.parseChatResponse(responseRaw);
      });
      validationErrors.push(...parsed.errors);

      if (parsed.body) {
        answer = parsed.body.answer ?? '';
        const ruleResult = mergeResults(
          validator.validateChatStatus(responseRaw.status(), testCase.caseId),
          validator.validateChatBody(parsed.body, testCase),
          validator.validateWorldCentralEvidence(parsed.body, testCase),
          validator.validateNoWrongSourceCitation(parsed.body, testCase)
        );
        validationErrors.push(...ruleResult.errors);

        const lmStudioResult = await test.step('LM Studio content answer validation', async () =>
          lmStudioValidationService.validate(
            {
              caseId: testCase.caseId,
              title: testCase.title,
              question: testCase.question,
              expectedResult: testCase.expectedResult,
              source: 'world-central'
            },
            answer
          )
        );
        lmStudioVerdict = lmStudioResult.verdict;
        lmStudioReason = lmStudioResult.reason;
        validationErrors.push(...lmStudioResult.errors);
      }

      const finalVerdict = presentationLogService.buildFinalVerdict(validationErrors);
      await presentationLogService.appendCaseResult({
        testCase,
        answer,
        chatStatus: responseRaw.status(),
        citationsCount: parsed.body?.citations?.length ?? 0,
        retrieval: {
          totalDataItems: parsed.body?.answerLog?.retrieval?.totalDataItems ?? 0,
          totalChunks: parsed.body?.answerLog?.retrieval?.totalChunks ?? 0
        },
        lmStudioVerdict,
        lmStudioReason,
        finalErrors: validationErrors,
        finalVerdict,
        responseBody: parsed.body
      });

      await attachmentService.attachText(
        `${testCase.caseId}-chat-response`,
        JSON.stringify(parsed.body, null, 2)
      );
      await attachmentService.attachText(
        `${testCase.caseId}-run-log-path`,
        presentationLogService.getFilePath()
      );

      expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
      console.info(`--- Test end: ${testCase.caseId}`);
    });
  }
});
