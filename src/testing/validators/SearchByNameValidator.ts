import { NameSearchBenchResponse } from '../../api/repositories/NameSearchBenchRepository';
import { ValidationResult } from './ValidationResult';

export class SearchByNameValidator {
  public validateAdminSuccessStatus(status: number): ValidationResult {
    const errors: string[] = [];
    if (status !== 200) {
      errors.push(`/bench/name expected HTTP 200 for admin request, got ${status}.`);
    }
    return { errors };
  }

  public validateNonAdminBlockedStatus(status: number, role: string): ValidationResult {
    const errors: string[] = [];
    if (status !== 401 && status !== 403) {
      errors.push(`/bench/name expected HTTP 401 or 403 for role=${role}, got ${status}.`);
    }
    return { errors };
  }

  public validateEmptyNameStatus(status: number): ValidationResult {
    const errors: string[] = [];
    if (status !== 400) {
      errors.push(`/bench/name empty name expected HTTP 400, got ${status}.`);
    }
    return { errors };
  }

  public validateEmptyNameBody(bodyText: string): ValidationResult {
    const errors: string[] = [];
    if (!bodyText.toLowerCase().includes('name is required')) {
      errors.push('/bench/name empty name response should contain "name is required".');
    }
    return { errors };
  }

  public validateNoMatchesLeaked(body: NameSearchBenchResponse | null): ValidationResult {
    const errors: string[] = [];
    if (!body) return { errors };

    if (Array.isArray(body.matches) && body.matches.length > 0) {
      errors.push('Blocked /bench/name response unexpectedly returned matches.');
    }
    return { errors };
  }

  public validateResponseShape(body: NameSearchBenchResponse | null): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/bench/name response body was not parsed.');
      return { errors };
    }
    if (!Number.isFinite(body.count)) {
      errors.push('/bench/name response count should be a number.');
    }
    if (!Number.isFinite(body.elapsedMs)) {
      errors.push('/bench/name response elapsedMs should be a number.');
    }
    if (!Array.isArray(body.matches)) {
      errors.push('/bench/name response matches should be an array.');
    }
    return { errors };
  }

  public validateKnownTitleTopMatch(
    body: NameSearchBenchResponse | null,
    requiredTerms: string[],
    minCoverage: number
  ): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/bench/name response body was not parsed.');
      return { errors };
    }
    if (body.count <= 0) {
      errors.push(`/bench/name expected count > 0 for known title, got ${body.count}.`);
    }
    if (!Array.isArray(body.matches) || body.matches.length === 0) {
      errors.push('/bench/name expected non-empty matches array for known title.');
      return { errors };
    }

    const topMatch = body.matches[0];
    if (topMatch.rank !== 1) {
      errors.push(`/bench/name expected top match rank=1, got ${String(topMatch.rank)}.`);
    }

    const title = topMatch.title ?? '';
    const normalizedTitle = title.toLowerCase();
    for (const term of requiredTerms) {
      if (!normalizedTitle.includes(term.toLowerCase())) {
        errors.push(`Top title "${title}" does not contain expected term "${term}".`);
      }
    }

    if (!Number.isFinite(topMatch.coverage) || topMatch.coverage < minCoverage) {
      errors.push(
        `/bench/name expected top match coverage >= ${minCoverage}, got ${String(
          topMatch.coverage
        )}.`
      );
    }
    if (topMatch.isApproximate !== false) {
      errors.push('/bench/name expected exact known-title top match isApproximate=false.');
    }

    return { errors };
  }

  public validateMatchesUseOnlySource(
    body: NameSearchBenchResponse | null,
    expectedSource: string
  ): ValidationResult {
    const errors: string[] = [];
    if (!body) {
      errors.push('/bench/name response body was not parsed.');
      return { errors };
    }
    if (!Array.isArray(body.matches)) {
      errors.push('/bench/name response matches should be an array.');
      return { errors };
    }

    body.matches.forEach((match, index) => {
      if (match.source !== expectedSource) {
        errors.push(
          `/bench/name matches[${index}] expected source=${expectedSource}, got ${String(
            match.source
          )}.`
        );
      }
    });
    return { errors };
  }
}
