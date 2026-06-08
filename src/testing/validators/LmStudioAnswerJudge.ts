import { LmStudioRepository } from '../repositories/LmStudioRepository';

export type LmStudioVerdict = 'correct' | 'incorrect';

export interface LmStudioJudgeCase {
  id: string;
  title: string;
  question: string;
  knownFacts?: string[];
}

export interface LmStudioJudgeInput {
  testCase: LmStudioJudgeCase;
  actualAnswer: string;
  ruleValidationErrors: string[];
}

export interface LmStudioExpectedResultJudgeInput {
  caseId: string;
  question: string;
  expectedResult: string;
  actualAnswer: string;
}

export interface LmStudioJudgeResult {
  verdict: LmStudioVerdict;
  reason: string;
  rawContent: string;
  model?: string;
}

export type LmStudioExpectedResultJudgePrecision = 0 | 1 | 2 | 3 | 4;

export interface LmStudioAnswerJudgeOptions {
  expectedResultJudgePrecision?: LmStudioExpectedResultJudgePrecision;
}

interface LmStudioVerdictPayload {
  verdict?: unknown;
  reason?: unknown;
}

export class LmStudioAnswerJudge {
  private readonly expectedResultJudgePrecision: LmStudioExpectedResultJudgePrecision;

  constructor(
    private readonly repository: LmStudioRepository,
    options: LmStudioAnswerJudgeOptions = {}
  ) {
    this.expectedResultJudgePrecision = options.expectedResultJudgePrecision ?? 3;
  }

  public async judgeAnswer(input: LmStudioJudgeInput): Promise<LmStudioJudgeResult> {
    if (!input.testCase.knownFacts || input.testCase.knownFacts.length === 0) {
      throw new Error(`LM Studio judge cannot run without knownFacts for ${input.testCase.id}.`);
    }

    const response = await this.repository.createChatCompletion(
      [
        {
          role: 'system',
          content:
            'You are a strict QA judge for workbook-grounded chat answers. Use only the supplied known facts. Do not use outside knowledge. Return only valid JSON with keys verdict and reason.'
        },
        {
          role: 'user',
          content: this.buildPrompt(input)
        }
      ],
      {
        temperature: 0,
        maxTokens: 160
      }
    );

    const parsed = this.parseVerdict(response.content);
    return {
      ...parsed,
      rawContent: response.content,
      model: response.model
    };
  }

  public async judgeExpectedResultAnswer(
    input: LmStudioExpectedResultJudgeInput
  ): Promise<LmStudioJudgeResult> {
    const response = await this.repository.createChatCompletion(
      [
        {
          role: 'system',
          content: this.getExpectedResultSystemPrompt()
        },
        {
          role: 'user',
          content: this.buildExpectedResultPrompt(input)
        }
      ],
      {
        temperature: 0,
        maxTokens: 520
      }
    );

    const parsed = this.parseVerdict(response.content);
    return {
      ...parsed,
      rawContent: response.content,
      model: response.model
    };
  }

  private buildPrompt(input: LmStudioJudgeInput): string {
    const knownFacts = input.testCase.knownFacts
      ?.map((fact, index) => `${index + 1}. ${fact}`)
      .join('\n');
    const ruleErrors = input.ruleValidationErrors.map((error) => `- ${error}`).join('\n');

    return [
      `Test case: ${input.testCase.id} - ${input.testCase.title}`,
      '',
      'Question:',
      input.testCase.question,
      '',
      'Known facts:',
      knownFacts,
      '',
      'Actual answer to judge:',
      input.actualAnswer,
      '',
      'Rule-based validation errors that triggered this fallback:',
      ruleErrors,
      '',
      'Decision rules:',
      '- Return {"verdict":"correct","reason":"..."} if the actual answer is substantially correct according to the known facts.',
      '- Return {"verdict":"incorrect","reason":"..."} if the actual answer contradicts the known facts, omits core requested facts, invents unsupported details, or fails to answer the question.',
      '- If forbidden/problematic text appears only as a warning or negation and the answer is otherwise correct, you may return correct, but explain why in reason.',
      '- Keep reason short and concrete.',
      '- Return only JSON. No markdown. No extra text.'
    ].join('\n');
  }

  private buildExpectedResultPrompt(input: LmStudioExpectedResultJudgeInput): string {
    return [
      `Test case: ${input.caseId}`,
      '',
      'Question:',
      input.question,
      '',
      'Expected result:',
      input.expectedResult,
      '',
      'Actual answer to judge:',
      input.actualAnswer,
      '',
      `Judge precision level: ${this.expectedResultJudgePrecision}`,
      '',
      'Decision rules:',
      ...this.getExpectedResultDecisionRules(),
      '- Keep reason short and concrete.',
      '- Return only JSON. No markdown. No extra text.'
    ].join('\n');
  }

  private getExpectedResultSystemPrompt(): string {
    const prompts: Record<LmStudioExpectedResultJudgePrecision, string> = {
      0: 'You are a very lenient QA judge for AI search answers. Use only the supplied question, expected result, and actual answer. Accept answers that are non-empty and contain minimal topical hints related to the question or expected result. Return only valid JSON with keys verdict and reason.',
      1: 'You are a lenient QA judge for AI search answers. Use only the supplied question, expected result, and actual answer. Accept partially correct answers when the main topic is recognizable and there is no clear contradiction. Return only valid JSON with keys verdict and reason.',
      2: 'You are a balanced QA judge for AI search answers. Use only the supplied question, expected result, and actual answer. Accept answers that cover the main expected meaning, even if minor details are missing or phrased differently. Return only valid JSON with keys verdict and reason.',
      3: 'You are a strict QA judge for AI search answers. Use only the supplied question, expected result, and actual answer. Return only valid JSON with keys verdict and reason.',
      4: 'You are a very strict QA judge for AI search answers. Use only the supplied question, expected result, and actual answer. Require precise agreement with the expected result and reject unsupported additions, ambiguity, or missing requested details. Return only valid JSON with keys verdict and reason.'
    };

    return prompts[this.expectedResultJudgePrecision];
  }

  private getExpectedResultDecisionRules(): string[] {
    const rules: Record<LmStudioExpectedResultJudgePrecision, string[]> = {
      0: [
        '- Return {"verdict":"correct","reason":"..."} if the actual answer is non-empty and contains at least minimal hints connected to the question or expected result.',
        '- Accept broad topic overlap, partial mentions, approximate wording, and incomplete answers.',
        '- Return {"verdict":"incorrect","reason":"..."} only if the answer is empty, unrelated to the topic, mostly an error/refusal, or directly contradicts the expected result.',
        '- If the expected result describes expected retrieval behavior instead of a literal answer, accept any answer that appears to follow the same general topic or behavior.'
      ],
      1: [
        '- Return {"verdict":"correct","reason":"..."} if the actual answer addresses the same topic and includes at least one important element from the expected result.',
        '- Accept partial answers, paraphrases, formatting differences, and minor omissions.',
        '- Return {"verdict":"incorrect","reason":"..."} if the answer is unrelated, fails to answer the question at all, or clearly contradicts a core expected fact.',
        '- If the expected result describes expected retrieval behavior instead of a literal answer, judge whether the actual answer broadly follows that behavior.'
      ],
      2: [
        '- Return {"verdict":"correct","reason":"..."} if the actual answer answers the question and captures the main meaning of the expected result.',
        '- Treat equivalent wording, markdown formatting, equivalent date/time formats, and minor missing supporting details as acceptable.',
        '- Return {"verdict":"incorrect","reason":"..."} if the answer omits the main requested fact, gives a different entity/place/time/price, or contains a clear contradiction.',
        '- If the expected result describes expected retrieval behavior instead of a literal answer, judge whether the actual answer follows the main behavior.'
      ],
      3: [
        '- Return {"verdict":"correct","reason":"..."} if the actual answer directly answers the question and substantially matches the expected result.',
        '- Treat equivalent wording, markdown formatting, and equivalent date/time formats as acceptable.',
        '- Return {"verdict":"incorrect","reason":"..."} if the actual answer contradicts the expected result, omits the core requested fact, gives a different entity/place/time/price, or hallucinates an answer when the expected result says no result/not referenced.',
        '- If the expected result describes expected retrieval behavior instead of a literal answer, judge whether the actual answer follows that behavior.'
      ],
      4: [
        '- Return {"verdict":"correct","reason":"..."} only if the actual answer directly answers the question and closely matches all material parts of the expected result.',
        '- Treat equivalent wording, markdown formatting, and equivalent date/time formats as acceptable only when they preserve the same concrete meaning.',
        '- Return {"verdict":"incorrect","reason":"..."} if any requested fact is missing, vague, contradicted, assigned to the wrong entity/place/time/price, or mixed with unsupported details.',
        '- If the expected result says no result/not referenced, return incorrect unless the actual answer clearly says the requested information was not found or is not referenced.',
        '- If the expected result describes expected retrieval behavior instead of a literal answer, require the actual answer to clearly follow that behavior.'
      ]
    };

    return rules[this.expectedResultJudgePrecision];
  }

  private parseVerdict(content: string): LmStudioJudgeResult {
    const normalized = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const jsonMatch = normalized.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`LM Studio verdict was not JSON: ${content.slice(0, 500)}`);
    }

    let payload: LmStudioVerdictPayload;
    try {
      payload = JSON.parse(jsonMatch[0]) as LmStudioVerdictPayload;
    } catch (err) {
      throw new Error(
        `Failed to parse LM Studio verdict JSON: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    const verdict = this.parseVerdictValue(payload.verdict, content);
    const reason = this.parseReasonValue(payload.reason);

    return {
      verdict,
      reason,
      rawContent: content
    };
  }

  private parseVerdictValue(value: unknown, rawContent: string): LmStudioVerdict {
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'correct' || normalized === 'incorrect') {
        return normalized;
      }
    }

    if (typeof value === 'boolean') {
      return value ? 'correct' : 'incorrect';
    }

    if (value && typeof value === 'object') {
      const nested = value as Record<string, unknown>;
      for (const key of ['verdict', 'value', 'result', 'label']) {
        if (Object.prototype.hasOwnProperty.call(nested, key)) {
          return this.parseVerdictValue(nested[key], rawContent);
        }
      }
    }

    throw new Error(
      `LM Studio verdict must be correct or incorrect, got: ${this.formatUnknownValue(value)}. Raw content: ${rawContent.slice(0, 500)}`
    );
  }

  private parseReasonValue(value: unknown): string {
    if (typeof value === 'string') {
      return value.trim() || 'LM Studio did not provide a reason.';
    }

    if (value === null || value === undefined) {
      return 'LM Studio did not provide a reason.';
    }

    return this.formatUnknownValue(value);
  }

  private formatUnknownValue(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }

    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
}
