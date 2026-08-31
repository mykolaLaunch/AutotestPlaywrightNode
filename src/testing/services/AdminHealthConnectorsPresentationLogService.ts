import { TestInfo } from '@playwright/test';
import {
  AuthBoundaryObservation,
  DefinitionsContractObservation,
  HealthContractObservation,
  RescanContractObservation
} from '../repositories/CorporateAdminHealthConnectorsRepository';

export class AdminHealthConnectorsPresentationLogService {
  constructor(private readonly testInfo: TestInfo) {}

  public async attachHealth(observation: HealthContractObservation): Promise<void> {
    await this.attachJson('health_response', {
      status: observation.status,
      body: observation.body,
      parseErrors: observation.errors
    });
  }

  public async attachDefinitions(
    observation: DefinitionsContractObservation
  ): Promise<void> {
    await this.attachJson('connectors_definitions_response', {
      status: observation.status,
      definitionsCount: observation.body?.length ?? null,
      parseErrors: observation.errors
    });
  }

  public async attachRescan(observation: RescanContractObservation): Promise<void> {
    await this.attachJson('rescan_contract_summary', {
      beforeStatus: observation.before.status,
      beforeCount: observation.before.body?.length ?? null,
      beforeParseErrors: observation.before.errors,
      rescanStatus: observation.rescanStatus,
      afterStatus: observation.after.status,
      afterCount: observation.after.body?.length ?? null,
      afterParseErrors: observation.after.errors
    });
  }

  public async attachAuthBoundary(observation: AuthBoundaryObservation): Promise<void> {
    await this.attachJson('corporate_auth_boundary_response', observation);
  }

  private async attachJson(name: string, value: unknown): Promise<void> {
    await this.testInfo.attach(name, {
      body: JSON.stringify(value, null, 2),
      contentType: 'application/json'
    });
  }
}
