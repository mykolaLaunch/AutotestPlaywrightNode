import { APIRequestContext } from '@playwright/test';
import { AuthRole } from '../../api/models/auth';
import { AdminConnectorsRepository } from '../../api/repositories/AdminConnectorsRepository';
import { HealthRepository } from '../../api/repositories/HealthRepository';
import { AuthTokenProvider } from '../auth/AuthTokenProvider';
import { loadEnvOnce } from '../utils/envLoader';

export interface HealthContractObservation {
  status: number;
  body: string | null;
  errors: string[];
}

export interface DefinitionsContractObservation {
  status: number;
  body: unknown[] | null;
  errors: string[];
}

export interface RescanContractObservation {
  before: DefinitionsContractObservation;
  rescanStatus: number;
  after: DefinitionsContractObservation;
}

export interface AuthBoundaryObservation {
  endpoint: string;
  status: number;
  role?: AuthRole;
}

export class CorporateAdminHealthConnectorsRepository {
  private readonly apiBaseUrl: string;
  private tokenProvider?: AuthTokenProvider;
  private authenticatedHealthRepository?: HealthRepository;
  private readonly authenticatedConnectorsRepositories = new Map<
    AuthRole,
    AdminConnectorsRepository
  >();

  constructor(
    private readonly request: APIRequestContext,
    apiBaseUrl: string | undefined
  ) {
    loadEnvOnce();
    const configuredApiBaseUrl = process.env.API_BASE_URL ?? apiBaseUrl;

    if (!configuredApiBaseUrl) {
      throw new Error(
        'Playwright baseURL is not configured. Set API_BASE_URL or configure use.baseURL.'
      );
    }

    this.apiBaseUrl = configuredApiBaseUrl.replace(/\/+$/, '');
  }

  public async getHealthAsAdmin(): Promise<HealthContractObservation> {
    const repository = await this.getAuthenticatedHealthRepository();
    const response = await repository.getHealthRaw();
    const parsed = await repository.readTextResponse(response);

    return {
      status: response.status(),
      body: parsed.body,
      errors: parsed.errors
    };
  }

  public async getDefinitionsAsAdmin(): Promise<DefinitionsContractObservation> {
    const repository = await this.getAuthenticatedConnectorsRepository('admin');
    return this.getDefinitions(repository);
  }

  public async rescanAsAdmin(): Promise<RescanContractObservation> {
    const repository = await this.getAuthenticatedConnectorsRepository('admin');
    const before = await this.getDefinitions(repository);
    const rescanResponse = await repository.postRescanRaw();
    const after = await this.getDefinitions(repository);

    return {
      before,
      rescanStatus: rescanResponse.status(),
      after
    };
  }

  public async rescanAsViewer(): Promise<AuthBoundaryObservation> {
    const repository = await this.getAuthenticatedConnectorsRepository('viewer');
    const response = await repository.postRescanRaw();

    return {
      endpoint: '/admin/connectors/rescan',
      role: 'viewer',
      status: response.status()
    };
  }

  public async getDefinitionsWithoutAuth(): Promise<AuthBoundaryObservation> {
    const repository = new AdminConnectorsRepository(this.request, this.apiBaseUrl);
    const response = await repository.getDefinitionsRaw();

    return {
      endpoint: '/admin/connectors/definitions',
      status: response.status()
    };
  }

  public async rescanWithoutAuth(): Promise<AuthBoundaryObservation> {
    const repository = new AdminConnectorsRepository(this.request, this.apiBaseUrl);
    const response = await repository.postRescanRaw();

    return {
      endpoint: '/admin/connectors/rescan',
      status: response.status()
    };
  }

  private async getDefinitions(
    repository: AdminConnectorsRepository
  ): Promise<DefinitionsContractObservation> {
    const response = await repository.getDefinitionsRaw();
    const parsed = await repository.parseDefinitionsResponse(response);

    return {
      status: response.status(),
      body: parsed.body,
      errors: parsed.errors
    };
  }

  private async getAuthenticatedHealthRepository(): Promise<HealthRepository> {
    if (!this.authenticatedHealthRepository) {
      const token = await this.getTokenProvider().getToken('admin');
      this.authenticatedHealthRepository = new HealthRepository(
        this.request,
        this.apiBaseUrl
      ).withBearerToken(token.accessToken);
    }

    return this.authenticatedHealthRepository;
  }

  private async getAuthenticatedConnectorsRepository(
    role: AuthRole
  ): Promise<AdminConnectorsRepository> {
    let repository = this.authenticatedConnectorsRepositories.get(role);
    if (!repository) {
      const token = await this.getTokenProvider().getToken(role);
      repository = new AdminConnectorsRepository(
        this.request,
        this.apiBaseUrl
      ).withBearerToken(token.accessToken);
      this.authenticatedConnectorsRepositories.set(role, repository);
    }

    return repository;
  }

  private getTokenProvider(): AuthTokenProvider {
    if (!this.tokenProvider) {
      this.tokenProvider = new AuthTokenProvider(this.request);
    }

    return this.tokenProvider;
  }
}
