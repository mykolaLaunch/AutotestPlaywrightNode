import fs from 'fs';
import path from 'path';
import { AnswerExpectations } from '../validators/AnswerEvaluationValidator';

export interface GeneralKnowledgeCase {
  id: string;
  question: string;
  expectations?: AnswerExpectations;
}

export interface MixedRetrievalCase {
  id: string;
  question: string;
  expectedStrategy?: string;
  expectations?: AnswerExpectations;
}

export interface EntityProfileCase {
  id: string;
  question: string;
  expectations?: AnswerExpectations;
}

export interface ExpectedFact {
  label: string;
  variants: string[];
}

export interface CpsLosAngelesCase {
  id: string;
  title: string;
  question: string;
  expectedFacts: ExpectedFact[];
  minimumMatches: number;
  forbiddenPhrases?: string[];
  knownFacts?: string[];
}

export interface ExpectedAnswerCase {
  caseId: string;
  title: string;
  question: string;
  expectedResult: string;
  source?: string;
}

export class TestCaseRepository {
  private readonly baseDir: string;

  constructor(baseDir: string = path.join(process.cwd(), 'testCases')) {
    this.baseDir = baseDir;
  }

  public getGeneralKnowledgeCases(): GeneralKnowledgeCase[] {
    return this.readJson<GeneralKnowledgeCase[]>('chat-general-knowledge.json');
  }

  public getMixedRetrievalCases(): MixedRetrievalCase[] {
    return this.readJson<MixedRetrievalCase[]>('chat-mixed-retrieval.json');
  }

  public getEntityProfileCases(): EntityProfileCase[] {
    return this.readJson<EntityProfileCase[]>('chat-entity-profile.json');
  }

  public getCpsLosAngelesCases(): CpsLosAngelesCase[] {
    return this.readJson<CpsLosAngelesCase[]>('cps-los-angeles-chat-cases.json');
  }

  public getMatangaLosAngelesExpectedAnswerCases(): ExpectedAnswerCase[] {
    return this.readJson<ExpectedAnswerCase[]>('matanga-los-angeles-expected-answer-cases.json');
  }

  private readJson<T>(fileName: string): T {
    const filePath = path.join(this.baseDir, fileName);
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  }
}
