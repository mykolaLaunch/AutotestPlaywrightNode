import { test, expect } from '../testLogger';
import { AdminConnectorsRepository } from '../../src/api/repositories/AdminConnectorsRepository';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { AdminConnectorsValidator } from '../../src/testing/validators/AdminConnectorsValidator';
import { mergeResults } from '../../src/testing/validators/ValidationResult';
import { WorldCentralConnectorDefinitionValidator } from '../../src/testing/validators/WorldCentralConnectorDefinitionValidator';

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5198';

test.describe('World Central connector contracts', {
  tag: ['@api', '@admin', '@contracts', '@world-central', '@smoke']
}, () => {
  test('WC-CONTRACT-001 World Central connector definition is available', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const adminToken = await tokenProvider.getToken('admin');
    const repository = new AdminConnectorsRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const adminValidator = new AdminConnectorsValidator();
    const worldCentralValidator = new WorldCentralConnectorDefinitionValidator();

    console.info('--- WC-CONTRACT-001 start');
    const response = await repository.getDefinitionsRaw();
    const parsed = await repository.parseDefinitionsResponse(response);
    const definition = worldCentralValidator.findWorldCentralDefinition(parsed.body);

    const result = mergeResults(
      adminValidator.validateDefinitionsStatus(response.status()),
      adminValidator.validateDefinitionsBody(parsed.body),
      worldCentralValidator.validateDefinitionExists(definition),
      { errors: parsed.errors }
    );

    test.info().attach('world_central_definition_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          definitionsCount: parsed.body?.length,
          definition
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- WC-CONTRACT-001 end');
  });

  test('WC-CONTRACT-002 World Central settings schema exposes v1.5 endpoint defaults', async ({
    request
  }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const adminToken = await tokenProvider.getToken('admin');
    const repository = new AdminConnectorsRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const adminValidator = new AdminConnectorsValidator();
    const worldCentralValidator = new WorldCentralConnectorDefinitionValidator();

    console.info('--- WC-CONTRACT-002 start');
    const response = await repository.getDefinitionsRaw();
    const parsed = await repository.parseDefinitionsResponse(response);
    const definition = worldCentralValidator.findWorldCentralDefinition(parsed.body);
    const schemaParse = worldCentralValidator.parseSettingsJsonSchema(definition);

    const result = mergeResults(
      adminValidator.validateDefinitionsStatus(response.status()),
      adminValidator.validateDefinitionsBody(parsed.body),
      worldCentralValidator.validateDefinitionExists(definition),
      { errors: schemaParse.errors },
      worldCentralValidator.validateEndpointSchema(schemaParse.schema),
      worldCentralValidator.validateEndpointUi(schemaParse.schema),
      { errors: parsed.errors }
    );

    test.info().attach('world_central_settings_schema_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          schema: schemaParse.schema,
          schemaParseErrors: schemaParse.errors
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- WC-CONTRACT-002 end');
  });
});
