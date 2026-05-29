import { test, expect } from '../testLogger';
import { AuthRepository } from '../../src/api/repositories/AuthRepository';
import { AdminConnectorsRepository } from '../../src/api/repositories/AdminConnectorsRepository';
import { AuthRole } from '../../src/api/models/auth';
import { AuthTokenProvider } from '../../src/testing/auth/AuthTokenProvider';
import { AuthValidator } from '../../src/testing/validators/AuthValidator';
import { AdminConnectorsValidator } from '../../src/testing/validators/AdminConnectorsValidator';
import { mergeResults } from '../../src/testing/validators/ValidationResult';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import { AuthSmokeLogger } from '../../src/testing/utils/AuthSmokeLogger';

loadEnvOnce();

const apiBaseUrl = process.env.API_BASE_URL ?? 'https://localhost:5199';
const smokeRoles: AuthRole[] = ['admin', 'viewer'];
const authLog = new AuthSmokeLogger();

test.describe('Corporate auth smoke', { tag: ['@api', '@corporate', '@auth', '@smoke'] }, () => {
  test('GET /auth/mode reports Corporate mode', async ({ request }) => {
    const authRepository = new AuthRepository(request, apiBaseUrl);
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/auth/mode',
      auth: 'none',
      expect: 'HTTP 200 and mode=Corporate'
    });
    const response = await authRepository.getModeRaw();
    const parsed = await authRepository.parseModeResponse(response);

    const result = mergeResults(
      validator.validateModeStatus(response.status()),
      validator.validateCorporateMode(parsed.body),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/auth/mode',
      status: response.status(),
      summary: {
        mode: parsed.body?.mode
      },
      errors: result.errors
    });

    test.info().attach('auth_mode_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('GET /auth/config returns OIDC client configuration', async ({ request }) => {
    const authRepository = new AuthRepository(request, apiBaseUrl);
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/auth/config',
      auth: 'none',
      expect: 'HTTP 200 with non-empty authority and clientId'
    });
    const response = await authRepository.getConfigRaw();
    const parsed = await authRepository.parseConfigResponse(response);

    const result = mergeResults(
      validator.validateConfigStatus(response.status()),
      validator.validateConfigBody(parsed.body),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/auth/config',
      status: response.status(),
      summary: {
        hasAuthority: Boolean(parsed.body?.authority),
        clientId: parsed.body?.clientId
      },
      errors: result.errors
    });

    test.info().attach('auth_config_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('GET /auth/config clientId matches AUTH_CLIENT_ID', async ({ request }) => {
    const authRepository = new AuthRepository(request, apiBaseUrl);
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/auth/config',
      auth: 'none',
      expect: `HTTP 200 and clientId=${process.env.AUTH_CLIENT_ID ?? 'AUTH_CLIENT_ID'}`
    });
    const response = await authRepository.getConfigRaw();
    const parsed = await authRepository.parseConfigResponse(response);

    const result = mergeResults(
      validator.validateConfigStatus(response.status()),
      validator.validateConfigBody(parsed.body),
      validator.validateConfigClientId(parsed.body, process.env.AUTH_CLIENT_ID),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/auth/config',
      status: response.status(),
      summary: {
        expectedClientId: process.env.AUTH_CLIENT_ID,
        actualClientId: parsed.body?.clientId
      },
      errors: result.errors
    });

    test.info().attach('auth_config_client_id_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          expectedClientId: process.env.AUTH_CLIENT_ID,
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('GET /auth/config authority matches AUTH_TOKEN_URL realm', async ({ request }) => {
    const authRepository = new AuthRepository(request, apiBaseUrl);
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/auth/config',
      auth: 'none',
      expect: 'HTTP 200 and authority matching AUTH_TOKEN_URL realm'
    });
    const response = await authRepository.getConfigRaw();
    const parsed = await authRepository.parseConfigResponse(response);

    const result = mergeResults(
      validator.validateConfigStatus(response.status()),
      validator.validateConfigBody(parsed.body),
      validator.validateConfigAuthorityMatchesTokenUrl(parsed.body, process.env.AUTH_TOKEN_URL),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/auth/config',
      status: response.status(),
      summary: {
        authority: parsed.body?.authority,
        hasTokenUrl: Boolean(process.env.AUTH_TOKEN_URL)
      },
      errors: result.errors
    });

    test.info().attach('auth_config_authority_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          tokenUrl: process.env.AUTH_TOKEN_URL,
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Smoke users can authenticate through Keycloak password grant', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    const validator = new AuthValidator();
    const tokenRoles: AuthRole[] = ['admin', 'viewer'];

    for (const role of tokenRoles) {
      const username = process.env[`AUTH_${role.toUpperCase()}_USERNAME`] ?? 'missing env username';
      authLog.tokenRequest(role, username, process.env.AUTH_TOKEN_URL);
      const roleToken = await tokenProvider.getToken(role);
      const result = validator.validateRoleToken(roleToken, role);
      authLog.tokenResponse(
        role,
        {
          username: roleToken.username,
          hasAccessToken: roleToken.accessToken.length > 0,
          expiresAt: new Date(roleToken.expiresAtMs).toISOString()
        },
        result.errors
      );

      test.info().attach(`auth_token_${role}_diagnostics`, {
        body: JSON.stringify(
          {
            role: roleToken.role,
            username: roleToken.username,
            expiresAtMs: roleToken.expiresAtMs,
            hasAccessToken: roleToken.accessToken.length > 0
          },
          null,
          2
        ),
        contentType: 'application/json'
      });

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    }
  });

  for (const role of smokeRoles) {
    test(`GET /auth/me returns current user for ${role}`, async ({ request }) => {
      const tokenProvider = new AuthTokenProvider(request);
      const username = process.env[`AUTH_${role.toUpperCase()}_USERNAME`] ?? 'missing env username';
      authLog.tokenRequest(role, username, process.env.AUTH_TOKEN_URL);
      const roleToken = await tokenProvider.getToken(role);
      authLog.tokenResponse(
        role,
        {
          username: roleToken.username,
          hasAccessToken: roleToken.accessToken.length > 0,
          expiresAt: new Date(roleToken.expiresAtMs).toISOString()
        },
        []
      );
      const authRepository = new AuthRepository(request, apiBaseUrl).withBearerToken(
        roleToken.accessToken
      );
      const validator = new AuthValidator();

      authLog.request({
        method: 'GET',
        endpoint: '/auth/me',
        auth: `bearer token for role=${role}, username=${roleToken.username}`,
        expect: `HTTP 200, non-empty id, roles include ${role}`
      });
      const response = await authRepository.getMeRaw();
      const parsed = await authRepository.parseMeResponse(response);

      const result = mergeResults(
        validator.validateMeStatus(response.status(), role),
        validator.validateMeBody(parsed.body, role, roleToken.username),
        { errors: parsed.errors }
      );
      authLog.response({
        method: 'GET',
        endpoint: '/auth/me',
        status: response.status(),
        summary: {
          idPresent: Boolean(parsed.body?.id),
          principalIdPresent: Boolean(parsed.body?.principalId),
          roles: parsed.body?.roles,
          groupsCount: parsed.body?.groups?.length
        },
        errors: result.errors
      });

      test.info().attach(`auth_me_${role}_response`, {
        body: JSON.stringify(
          {
            status: response.status(),
            username: roleToken.username,
            body: parsed.body
          },
          null,
          2
        ),
        contentType: 'application/json'
      });

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });
  }

  test('GET /auth/me returns stable admin identity contract', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    authLog.tokenRequest(
      'admin',
      process.env.AUTH_ADMIN_USERNAME ?? 'missing env username',
      process.env.AUTH_TOKEN_URL
    );
    const adminToken = await tokenProvider.getToken('admin');
    authLog.tokenResponse(
      'admin',
      {
        username: adminToken.username,
        hasAccessToken: adminToken.accessToken.length > 0,
        expiresAt: new Date(adminToken.expiresAtMs).toISOString()
      },
      []
    );
    const authRepository = new AuthRepository(request, apiBaseUrl).withBearerToken(
      adminToken.accessToken
    );
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/auth/me',
      auth: `bearer token for role=admin, username=${adminToken.username}`,
      expect: 'HTTP 200, id/principalId present, roles include admin, groups array present'
    });
    const response = await authRepository.getMeRaw();
    const parsed = await authRepository.parseMeResponse(response);

    const result = mergeResults(
      validator.validateMeStatus(response.status(), 'admin'),
      validator.validateAdminIdentityContract(parsed.body),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/auth/me',
      status: response.status(),
      summary: {
        idPresent: Boolean(parsed.body?.id),
        principalIdPresent: Boolean(parsed.body?.principalId),
        roles: parsed.body?.roles,
        groupsCount: parsed.body?.groups?.length
      },
      errors: result.errors
    });

    test.info().attach('auth_me_admin_identity_contract_response', {
      body: JSON.stringify(
        {
          status: response.status(),
          username: adminToken.username,
          body: parsed.body
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Protected endpoint rejects missing token', async ({ request }) => {
    const adminConnectorsRepository = new AdminConnectorsRepository(request, apiBaseUrl);
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      auth: 'none',
      expect: 'HTTP 401'
    });
    const response = await adminConnectorsRepository.getDefinitionsRaw();
    const result = validator.validateUnauthorizedStatus(
      response.status(),
      '/admin/connectors/definitions'
    );
    authLog.response({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      status: response.status(),
      summary: {
        expectedStatus: 401
      },
      errors: result.errors
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Protected endpoint rejects invalid bearer token', async ({ request }) => {
    const adminConnectorsRepository = new AdminConnectorsRepository(
      request,
      apiBaseUrl
    ).withBearerToken('invalid-token');
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      auth: 'Bearer invalid-token',
      expect: 'HTTP 401'
    });
    const response = await adminConnectorsRepository.getDefinitionsRaw();
    const result = validator.validateUnauthorizedStatus(
      response.status(),
      '/admin/connectors/definitions'
    );
    authLog.response({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      status: response.status(),
      summary: {
        expectedStatus: 401
      },
      errors: result.errors
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Protected endpoint rejects malformed Authorization header', async ({ request }) => {
    const adminConnectorsRepository = new AdminConnectorsRepository(
      request,
      apiBaseUrl
    ).withAuthorizationHeader('Basic invalid-token');
    const validator = new AuthValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      auth: 'Basic invalid-token',
      expect: 'HTTP 401'
    });
    const response = await adminConnectorsRepository.getDefinitionsRaw();
    const result = validator.validateUnauthorizedStatus(
      response.status(),
      '/admin/connectors/definitions'
    );
    authLog.response({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      status: response.status(),
      summary: {
        expectedStatus: 401
      },
      errors: result.errors
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Admin token can read connector definitions', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    authLog.tokenRequest(
      'admin',
      process.env.AUTH_ADMIN_USERNAME ?? 'missing env username',
      process.env.AUTH_TOKEN_URL
    );
    const adminToken = await tokenProvider.getToken('admin');
    authLog.tokenResponse(
      'admin',
      {
        username: adminToken.username,
        hasAccessToken: adminToken.accessToken.length > 0,
        expiresAt: new Date(adminToken.expiresAtMs).toISOString()
      },
      []
    );
    const adminConnectorsRepository = new AdminConnectorsRepository(
      request,
      apiBaseUrl
    ).withBearerToken(adminToken.accessToken);
    const validator = new AdminConnectorsValidator();

    authLog.request({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      auth: `bearer token for role=admin, username=${adminToken.username}`,
      expect: 'HTTP 200 and non-empty connector definitions array'
    });
    const response = await adminConnectorsRepository.getDefinitionsRaw();
    const parsed = await adminConnectorsRepository.parseDefinitionsResponse(response);

    const result = mergeResults(
      validator.validateDefinitionsStatus(response.status()),
      validator.validateDefinitionsBody(parsed.body),
      { errors: parsed.errors }
    );
    authLog.response({
      method: 'GET',
      endpoint: '/admin/connectors/definitions',
      status: response.status(),
      summary: {
        definitionsCount: parsed.body?.length
      },
      errors: result.errors
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });

  test('Viewer token cannot run connector rescan', async ({ request }) => {
    const tokenProvider = new AuthTokenProvider(request);
    authLog.tokenRequest(
      'viewer',
      process.env.AUTH_VIEWER_USERNAME ?? 'missing env username',
      process.env.AUTH_TOKEN_URL
    );
    const viewerToken = await tokenProvider.getToken('viewer');
    authLog.tokenResponse(
      'viewer',
      {
        username: viewerToken.username,
        hasAccessToken: viewerToken.accessToken.length > 0,
        expiresAt: new Date(viewerToken.expiresAtMs).toISOString()
      },
      []
    );
    const adminConnectorsRepository = new AdminConnectorsRepository(
      request,
      apiBaseUrl
    ).withBearerToken(viewerToken.accessToken);
    const validator = new AuthValidator();

    authLog.request({
      method: 'POST',
      endpoint: '/admin/connectors/rescan',
      auth: `bearer token for role=viewer, username=${viewerToken.username}`,
      expect: 'HTTP 403'
    });
    const response = await adminConnectorsRepository.postRescanRaw();
    const result = validator.validateForbiddenStatus(
      response.status(),
      '/admin/connectors/rescan',
      'viewer'
    );
    authLog.response({
      method: 'POST',
      endpoint: '/admin/connectors/rescan',
      status: response.status(),
      summary: {
        expectedStatus: 403
      },
      errors: result.errors
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
  });
});
