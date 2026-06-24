import {
  WorldCentralRawItemRow,
  WorldCentralScopeRow
} from '../../db/repositories/WorldCentralRawItemRepository';
import {
  WorldCentralChunkSample,
  WorldCentralCollectionCount
} from '../../neo4j/WorldCentralDataItemRepository';
import { WORLD_CENTRAL_ENDPOINTS } from './WorldCentralConnectorDefinitionValidator';
import { ValidationResult } from './ValidationResult';

export const WORLD_CENTRAL_NEW_ENDPOINTS = ['surveys', 'apartments', 'operating_hours'];

const REQUIRED_MARKERS: Record<string, string[]> = {
  surveys: ['## Survey'],
  apartments: ['## Apartment'],
  operating_hours: ['Title', 'Status']
};

export class WorldCentralIngestionValidator {
  public validateEndpointScopes(scopes: WorldCentralScopeRow[]): ValidationResult {
    const errors: string[] = [];
    if (scopes.length === 0) {
      errors.push('Postgres ops.data_scope has no worldcentral_endpoint rows.');
      return { errors };
    }

    const scopeIds = new Set(scopes.map((scope) => scope.scope_external_id));
    for (const endpoint of WORLD_CENTRAL_ENDPOINTS) {
      if (!scopeIds.has(endpoint)) {
        errors.push(`Postgres ops.data_scope is missing worldcentral_endpoint "${endpoint}".`);
      }
    }

    for (const scope of scopes) {
      if (scope.scope_type !== 'worldcentral_endpoint') {
        errors.push(`Scope id=${scope.id} expected scope_type=worldcentral_endpoint, got ${scope.scope_type}.`);
      }
      if (scope.scope_external_id.includes('-')) {
        errors.push(
          `Scope id=${scope.id} uses stale hyphenated endpoint id "${scope.scope_external_id}".`
        );
      }
    }

    return { errors };
  }

  public validateRawItems(rawItems: WorldCentralRawItemRow[]): ValidationResult {
    const errors: string[] = [];
    if (rawItems.length === 0) {
      errors.push('Postgres raw.raw_item has no rows for source=world-central.');
      return { errors };
    }

    rawItems.forEach((row) => {
      if (row.source !== 'world-central') {
        errors.push(`Raw item id=${row.id} expected source=world-central, got ${row.source}.`);
      }
      if (!row.external_id || row.external_id.trim().length === 0) {
        errors.push(`Raw item id=${row.id} has empty external_id.`);
      }
    });

    return { errors };
  }

  public validateRawItemsForNewEndpoints(
    rowsByEndpoint: Record<string, WorldCentralRawItemRow[]>,
    supportsEndpointScopeLinkage: boolean
  ): ValidationResult {
    const errors: string[] = [];
    if (!supportsEndpointScopeLinkage) {
      return { errors };
    }

    for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
      const rows = rowsByEndpoint[endpoint] ?? [];
      if (rows.length === 0) {
        errors.push(`Postgres raw.raw_item has no rows linked to endpoint scope "${endpoint}".`);
        continue;
      }

      rows.forEach((row) => {
        if (row.source !== 'world-central') {
          errors.push(`Endpoint ${endpoint} raw item id=${row.id} expected source=world-central.`);
        }
        if (!row.external_id || row.external_id.trim().length === 0) {
          errors.push(`Endpoint ${endpoint} raw item id=${row.id} has empty external_id.`);
        }
        if (row.scope_id === null || row.scope_id === undefined) {
          errors.push(`Endpoint ${endpoint} raw item id=${row.id} has empty scope_id.`);
        }
        if (row.scope_external_id !== endpoint) {
          errors.push(
            `Endpoint ${endpoint} raw item id=${row.id} expected scope_external_id=${endpoint}, got ${String(
              row.scope_external_id
            )}.`
          );
        }
      });
    }
    return { errors };
  }

  public validateNeo4jCollectionCounts(counts: WorldCentralCollectionCount[]): ValidationResult {
    const errors: string[] = [];
    if (counts.length === 0) {
      errors.push('Neo4j has no DataItems for source=world-central.');
      return { errors };
    }

    const countsByCollection = new Map(counts.map((row) => [row.collectionId, row]));
    for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
      const row = countsByCollection.get(endpoint);
      if (!row) {
        errors.push(`Neo4j is missing world-central collectionId="${endpoint}".`);
        continue;
      }
      if (row.dataItems <= 0) {
        errors.push(`Neo4j collectionId="${endpoint}" expected DataItem count > 0.`);
      }
      if (row.chunks <= 0) {
        errors.push(`Neo4j collectionId="${endpoint}" expected Chunk count > 0.`);
      }
    }

    return { errors };
  }

  public validateNeo4jChunkSamples(
    samplesByEndpoint: Record<string, WorldCentralChunkSample[]>
  ): ValidationResult {
    const errors: string[] = [];
    for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
      const samples = samplesByEndpoint[endpoint] ?? [];
      if (samples.length === 0) {
        errors.push(`Neo4j returned no chunk samples for collectionId="${endpoint}".`);
        continue;
      }

      if (!samples.some((sample) => sample.chunkText && sample.chunkText.trim().length > 0)) {
        errors.push(`Neo4j collectionId="${endpoint}" has no non-empty chunk text in samples.`);
      }

      for (const sample of samples) {
        if (sample.collectionId !== endpoint) {
          errors.push(
            `Neo4j sample externalId=${String(sample.externalId)} expected collectionId=${endpoint}, got ${String(
              sample.collectionId
            )}.`
          );
        }
        if (!sample.externalId || sample.externalId.trim().length === 0) {
          errors.push(`Neo4j collectionId="${endpoint}" sample has empty externalId.`);
        }
        if (sample.rawVersionId === null) {
          errors.push(`Neo4j collectionId="${endpoint}" sample has empty or invalid rawVersionId.`);
        }
      }

      for (const marker of REQUIRED_MARKERS[endpoint] ?? []) {
        if (!samples.some((sample) => sample.chunkText?.includes(marker))) {
          errors.push(`Neo4j collectionId="${endpoint}" samples do not contain marker "${marker}".`);
        }
      }
    }

    return { errors };
  }
}
