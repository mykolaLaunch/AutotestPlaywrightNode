import { test, expect } from '../testLogger';
import { WorldCentralRawItemRepository } from '../../src/db/repositories/WorldCentralRawItemRepository';
import { WorldCentralDataItemRepository } from '../../src/neo4j/WorldCentralDataItemRepository';
import { loadEnvOnce } from '../../src/testing/utils/envLoader';
import {
  WORLD_CENTRAL_NEW_ENDPOINTS,
  WorldCentralIngestionValidator
} from '../../src/testing/validators/WorldCentralIngestionValidator';
import { mergeResults } from '../../src/testing/validators/ValidationResult';

loadEnvOnce();

test.describe('World Central read-only ingestion smoke', {
  tag: ['@api', '@db', '@postgres', '@neo4j', '@world-central', '@ingestion', '@smoke']
}, () => {
  test('WC-DB-001 World Central endpoint scopes and raw items exist in Postgres', async () => {
    const repository = new WorldCentralRawItemRepository();
    const validator = new WorldCentralIngestionValidator();

    console.info('--- WC-DB-001 start');
    const scopes = await repository.getEndpointScopes();
    const rawItems = await repository.getRawItems(50);
    const supportsEndpointScopeLinkage = await repository.supportsRawItemEndpointScopeLinkage();
    const rowsByEndpoint: Record<string, Awaited<ReturnType<typeof repository.getRawItemsByScopeExternalId>>> = {};

    if (supportsEndpointScopeLinkage) {
      for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
        rowsByEndpoint[endpoint] = await repository.getRawItemsByScopeExternalId(endpoint, 20);
      }
    }

    const result = mergeResults(
      validator.validateEndpointScopes(scopes),
      validator.validateRawItems(rawItems),
      validator.validateRawItemsForNewEndpoints(rowsByEndpoint, supportsEndpointScopeLinkage)
    );

    test.info().attach('world_central_postgres_summary', {
      body: JSON.stringify(
        {
          scopeCount: scopes.length,
          scopes,
          rawItemsCount: rawItems.length,
          rawItemsSample: rawItems,
          supportsEndpointScopeLinkage,
          rowsByEndpoint
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- WC-DB-001 end');
  });

  test('WC-NEO4J-001 World Central DataItems and chunks exist for new endpoints in Neo4j', async () => {
    const repository = new WorldCentralDataItemRepository();
    const validator = new WorldCentralIngestionValidator();

    console.info('--- WC-NEO4J-001 start');
    const collectionCounts = await repository.getCollectionCounts();
    const samplesByEndpoint: Record<
      string,
      Awaited<ReturnType<typeof repository.getChunkSamples>>
    > = {};

    for (const endpoint of WORLD_CENTRAL_NEW_ENDPOINTS) {
      samplesByEndpoint[endpoint] = await repository.getChunkSamples(endpoint, 20);
    }

    const result = mergeResults(
      validator.validateNeo4jCollectionCounts(collectionCounts),
      validator.validateNeo4jChunkSamples(samplesByEndpoint)
    );

    test.info().attach('world_central_neo4j_summary', {
      body: JSON.stringify(
        {
          collectionCounts,
          samplesByEndpoint
        },
        null,
        2
      ),
      contentType: 'application/json'
    });

    expect(result.errors, result.errors.join('\n')).toHaveLength(0);
    console.info('--- WC-NEO4J-001 end');
  });
});
