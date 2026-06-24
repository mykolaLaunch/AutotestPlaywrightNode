import { test, expect } from '../testLogger';
import { AuthRole } from '../../src/api/models/auth';
import { NameSearchBenchResponse, NameSearchBenchRepository } from '../../src/api/repositories/NameSearchBenchRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { SearchByNameValidator } from '../../src/testing/validators/SearchByNameValidator';
import { mergeResults } from '../../src/testing/validators/ValidationResult';

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5198';
const knownTitle = process.env.SEARCH_BY_NAME_KNOWN_TITLE ?? 'CPS Los Angeles';
const expectedTerms = (process.env.SEARCH_BY_NAME_EXPECTED_TERMS ?? 'CPS,Los Angeles')
  .split(',')
  .map((term) => term.trim())
  .filter((term) => term.length > 0);
const nonAdminRole: AuthRole = process.env.AUTH_VIEWER_USERNAME ? 'viewer' : 'user';

test.describe('Search by name bench API', { tag: ['@api', '@search-by-name', '@smoke'] }, () => {
  test('SBN-API-001 non-admin user cannot access /bench/name', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const roleToken = await tokenProvider.getToken(nonAdminRole);
    const repository = new NameSearchBenchRepository(request, apiBaseUrl).withBearerToken(
      roleToken.accessToken
    );
    const validator = new SearchByNameValidator();

    console.info(`--- SBN-API-001 start: role=${nonAdminRole}, title=${knownTitle}`);
    const response = await repository.postRaw({ name: knownTitle, limit: 5 });
    const contentType = response.headers()['content-type'] ?? '';
    let parsedBody: NameSearchBenchResponse | null = null;
    const parseErrors: string[] = [];

    if (contentType.includes('application/json')) {
      const parsed = await repository.parseResponse(response);
      parsedBody = parsed.body;
      parseErrors.push(...parsed.errors);
    }

    const bodyText = parsedBody ? JSON.stringify(parsedBody) : await repository.readTextResponse(response);
    const result = mergeResults(
      validator.validateNonAdminBlockedStatus(response.status(), nonAdminRole),
      validator.validateNoMatchesLeaked(parsedBody)
    );

    test.info().attach('sbn_non_admin_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          role: nonAdminRole,
          parseErrors,
          body: bodyText
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- SBN-API-001 end');
  });

  test('SBN-API-002 admin receives validation error for empty /bench/name query', async ({
    request
  }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const adminToken = await tokenProvider.getToken('admin');
    const repository = new NameSearchBenchRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const validator = new SearchByNameValidator();

    console.info('--- SBN-API-002 start: empty name validation');
    const response = await repository.postRaw({ name: '', limit: 5 });
    test.skip(
      response.status() === 404,
      '/bench/name returned 404. Enable Retrieval:RerankerTelemetry=true to run validation checks.'
    );

    const bodyText = await repository.readTextResponse(response);

    const result = mergeResults(
      validator.validateEmptyNameStatus(response.status()),
      validator.validateEmptyNameBody(bodyText)
    );

    test.info().attach('sbn_empty_name_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          body: bodyText
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- SBN-API-002 end');
  });

  test('SBN-API-003 admin can find the default known title through /bench/name', async ({
    request
  }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const adminToken = await tokenProvider.getToken('admin');
    const repository = new NameSearchBenchRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const validator = new SearchByNameValidator();

    console.info(`--- SBN-API-003 start: title=${knownTitle}`);
    const response = await repository.postRaw({
      name: knownTitle,
      limit: 5,
      sources: null,
      dataItemTypes: null,
      fromUtc: null,
      toUtc: null
    });
    test.skip(
      response.status() === 404,
      '/bench/name returned 404. Enable Retrieval:RerankerTelemetry=true to run known-title checks.'
    );

    const parsed = await repository.parseResponse(response);

    const result = mergeResults(
      validator.validateAdminSuccessStatus(response.status()),
      validator.validateResponseShape(parsed.body),
      validator.validateKnownTitleTopMatch(parsed.body, expectedTerms, 0.75),
      { errors: parsed.errors }
    );

    test.info().attach('sbn_known_title_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          knownTitle,
          expectedTerms,
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- SBN-API-003 end');
  });

  test('SBN-API-004 /bench/name respects source filters', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const adminToken = await tokenProvider.getToken('admin');
    const repository = new NameSearchBenchRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const validator = new SearchByNameValidator();

    console.info(`--- SBN-API-004 start: title=${knownTitle}`);
    const fileSystemResponse = await repository.postRaw({
      name: knownTitle,
      limit: 5,
      sources: ['file-system']
    });
    test.skip(
      fileSystemResponse.status() === 404,
      '/bench/name returned 404. Enable Retrieval:RerankerTelemetry=true to run source-filter checks.'
    );

    const fileSystemParsed = await repository.parseResponse(fileSystemResponse);

    const worldCentralResponse = await repository.postRaw({
      name: knownTitle,
      limit: 5,
      sources: ['world-central']
    });
    const worldCentralParsed = await repository.parseResponse(worldCentralResponse);

    const result = mergeResults(
      validator.validateAdminSuccessStatus(fileSystemResponse.status()),
      validator.validateResponseShape(fileSystemParsed.body),
      validator.validateMatchesUseOnlySource(fileSystemParsed.body, 'file-system'),
      { errors: fileSystemParsed.errors },
      validator.validateAdminSuccessStatus(worldCentralResponse.status()),
      validator.validateResponseShape(worldCentralParsed.body),
      validator.validateMatchesUseOnlySource(worldCentralParsed.body, 'world-central'),
      { errors: worldCentralParsed.errors }
    );

    test.info().attach('sbn_source_filter_response', {
      body: JSON.stringify(
        {
          knownTitle,
          fileSystem: {
            status: fileSystemResponse.status(),
            count: fileSystemParsed.body?.count,
            matches: fileSystemParsed.body?.matches
          },
          worldCentral: {
            status: worldCentralResponse.status(),
            count: worldCentralParsed.body?.count,
            matches: worldCentralParsed.body?.matches
          }
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- SBN-API-004 end');
  });
});
