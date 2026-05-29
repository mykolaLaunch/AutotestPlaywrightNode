import { APIRequestContext } from '@playwright/test';
import { test, expect } from '../testLogger';
import { AuthRole } from '../../src/api/models/auth';
import { ChatRepository } from '../../src/api/repositories/ChatRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import {
  AnswerEvaluationValidator,
  AnswerExpectations,
  AnswerEvaluation
} from '../../src/testing/validators/AnswerEvaluationValidator';
import { GeneralKnowledgeValidator } from '../../src/testing/validators/GeneralKnowledgeValidator';
import { TestCaseRepository } from '../../src/testing/repositories/TestCaseRepository';
import { ChatLogRepository } from '../../src/testing/repositories/ChatLogRepository';
import { buildExpectationsLabel } from '../../src/testing/utils/expectationsLabel';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { mergeResults } from '../../src/testing/validators/ValidationResult';

interface GeneralKnowledgeCase {
  id: string;
  question: string;
  expectations?: AnswerExpectations;
}

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
const chatAuthRole = (process.env.CHAT_AUTH_ROLE ?? 'user') as AuthRole;
const chatWriteRoles: AuthRole[] = ['admin', 'manager', 'user'];
const specId = 'chat-general-knowledge-authenticated';
const testCaseRepository = new TestCaseRepository();
const cases: GeneralKnowledgeCase[] = testCaseRepository.getGeneralKnowledgeCases();

if (!chatWriteRoles.includes(chatAuthRole)) {
  throw new Error(
    `CHAT_AUTH_ROLE=${chatAuthRole} cannot call POST /chat. Use one of: ${chatWriteRoles.join(', ')}.`
  );
}

async function createAuthenticatedChatRepository(request: APIRequestContext): Promise<ChatRepository> {
  const tokenProvider = new AuthTokenProvider(request);
  const roleToken = await tokenProvider.getToken(chatAuthRole);

  return new ChatRepository(request, apiBaseUrl).withBearerToken(roleToken.accessToken);
}

test.describe('External general-knowledge cases with ChatWrite auth', () => {
  for (const tc of cases) {
    test(`${tc.id} - General knowledge question should not use personal data`, async ({ request }) => {
      const chatRepo = await createAuthenticatedChatRepository(request);
      const evaluationValidator = new AnswerEvaluationValidator();
      const generalKnowledgeValidator = new GeneralKnowledgeValidator();
      const chatLogRepository = new ChatLogRepository();

      const payload = {
        query: tc.question,
        model: 'string',
        includeAnswerLog: true
      };

      console.info(`--- Test start: ${tc.id}`);
      console.info(`Auth role: ${chatAuthRole}`);
      console.info(`Question: ${payload.query}`);
      console.info('Expected: correct general knowledge answer, no personal data usage.');
      console.info(`Expectations: ${buildExpectationsLabel(tc.expectations ?? {})}`);

      const responseRaw = await chatRepo.sendChatRaw(payload);
      const validationErrors: string[] = [];

      if (!responseRaw.ok()) {
        const responseText = await responseRaw.text();
        validationErrors.push(
          `POST /chat failed for role=${chatAuthRole}, status=${responseRaw.status()}: ${responseText}`
        );
      }

      let parsed: Awaited<ReturnType<ChatRepository['parseChatResponse']>> = {
        body: null,
        errors: []
      };
      if (responseRaw.ok()) {
        parsed = await chatRepo.parseChatResponse(responseRaw);
      }

      console.info('--- Response received');
      if (parsed.body) {
        console.info(`Answer: ${parsed.body.answer}`);
        console.info(`Citations count: ${parsed.body.citations?.length ?? 0}`);
        console.info(
          `AnswerLog retrieval: totalDataItems=${parsed.body.answerLog?.retrieval?.totalDataItems ?? 0}, totalChunks=${parsed.body.answerLog?.retrieval?.totalChunks ?? 0}`
        );
      }

      validationErrors.push(...parsed.errors);

      let evaluation: AnswerEvaluation = { passed: false };
      if (parsed.body) {
        const personalDataResult = generalKnowledgeValidator.validateNoPersonalDataUsage(parsed.body);
        const evaluationResult = await evaluationValidator.validate(
          payload.query,
          parsed.body.answer,
          tc.expectations ?? {}
        );
        evaluation = evaluationResult.evaluation;
        const combined = mergeResults(personalDataResult, evaluationResult.result);
        validationErrors.push(...combined.errors);
      } else {
        validationErrors.push('Chat response body was not parsed.');
      }

      console.info('--- Answer evaluation');
      console.info(`Mode: ${evaluation.mode ?? 'unknown'}`);
      console.info(`Passed: ${evaluation.passed}`);
      if (evaluation.reason) {
        console.info(`Reason: ${evaluation.reason}`);
      }

      if (parsed.body) {
        await chatLogRepository.appendCollectorLog(specId, tc.id, 's1', payload.query, parsed.body, tc.expectations, {
          ...evaluation,
          failureReason: validationErrors.length ? validationErrors.join(' ') : undefined
        });
      }

      expect(validationErrors, validationErrors.join('\n')).toHaveLength(0);
      console.info(`--- Test end: ${tc.id}`);
    });
  }
});
