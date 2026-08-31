import { test, expect } from '../testLogger';
import { CorporateAdminHealthConnectorsRepository } from '../../src/testing/repositories/CorporateAdminHealthConnectorsRepository';
import { AdminHealthConnectorsPresentationLogService } from '../../src/testing/services/AdminHealthConnectorsPresentationLogService';
import { AdminConnectorsValidator } from '../../src/testing/validators/AdminConnectorsValidator';

test.describe(
  'Admin health/connectors contracts',
  { tag: ['@api', '@admin', '@corporate', '@contracts', '@smoke'] },
  () => {
    test('GET /health returns alive response for admin', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.getHealthAsAdmin();
      const result = validator.validateHealthContract(observation);
      await presentation.attachHealth(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });

    test('GET /admin/connectors/definitions returns connector contracts for admin', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.getDefinitionsAsAdmin();
      const result = validator.validateDefinitionsContract(observation);
      await presentation.attachDefinitions(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });

    test('POST /admin/connectors/rescan succeeds for admin and definitions remain available', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.rescanAsAdmin();
      const result = validator.validateRescanContract(observation);
      await presentation.attachRescan(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });

    test('GET /admin/connectors/definitions returns 401 without auth', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.getDefinitionsWithoutAuth();
      const result = validator.validateCorporateAuthBoundary(observation);
      await presentation.attachAuthBoundary(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });

    test('POST /admin/connectors/rescan returns 401 without auth', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.rescanWithoutAuth();
      const result = validator.validateCorporateAuthBoundary(observation);
      await presentation.attachAuthBoundary(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });

    test('POST /admin/connectors/rescan returns 403 for viewer', async (
      { request, baseURL },
      testInfo
    ) => {
      const repository = new CorporateAdminHealthConnectorsRepository(request, baseURL);
      const validator = new AdminConnectorsValidator();
      const presentation = new AdminHealthConnectorsPresentationLogService(testInfo);

      const observation = await repository.rescanAsViewer();
      const result = validator.validateForbiddenForViewer(observation);
      await presentation.attachAuthBoundary(observation);

      expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    });
  }
);
