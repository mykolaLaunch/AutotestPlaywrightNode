import { CpsLosAngelesCase, ExpectedFact } from '../repositories/TestCaseRepository';
import { ValidationResult } from './ValidationResult';

export interface CpsFactMatchResult {
  matched: string[];
  missing: string[];
}

export interface CpsLosAngelesAnswerValidationResult extends ValidationResult {
  matchResult: CpsFactMatchResult;
}

export class CpsLosAngelesAnswerValidator {
  public validate(answer: string, testCase: CpsLosAngelesCase): CpsLosAngelesAnswerValidationResult {
    const errors: string[] = [];
    const matchResult = this.matchExpectedFacts(answer, testCase.expectedFacts);

    console.info(
      `Matched facts (${matchResult.matched.length}/${testCase.expectedFacts.length}): ${matchResult.matched.join('; ')}`
    );
    if (matchResult.missing.length > 0) {
      console.info(`Missing facts: ${matchResult.missing.join('; ')}`);
    }

    if (matchResult.matched.length < testCase.minimumMatches) {
      errors.push(
        `Expected at least ${testCase.minimumMatches} matched facts, got ${matchResult.matched.length}. Missing: ${matchResult.missing.join('; ')}`
      );
    }

    const normalizedAnswer = this.normalizeText(answer);
    for (const phrase of testCase.forbiddenPhrases ?? []) {
      if (normalizedAnswer.includes(this.normalizeText(phrase))) {
        errors.push(`Answer contains forbidden phrase: ${phrase}`);
      }
    }

    return { errors, matchResult };
  }

  private matchExpectedFacts(
    answer: string,
    expectedFacts: ExpectedFact[]
  ): CpsFactMatchResult {
    const normalizedAnswer = this.normalizeText(answer);
    const matched: string[] = [];
    const missing: string[] = [];

    for (const expectedFact of expectedFacts) {
      const isMatched = expectedFact.variants.some((variant) =>
        normalizedAnswer.includes(this.normalizeText(variant))
      );

      if (isMatched) {
        matched.push(expectedFact.label);
      } else {
        missing.push(`${expectedFact.label} (${expectedFact.variants.join(' | ')})`);
      }
    }

    return { matched, missing };
  }

  private normalizeText(value: string): string {
    return value
      .normalize('NFKD')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
}
