import { Neo4jTool } from './Neo4jTool';

export interface WorldCentralCollectionCount {
  collectionId: string | null;
  dataItems: number;
  chunks: number;
}

export interface WorldCentralChunkSample {
  externalId: string | null;
  collectionId: string | null;
  titleSearch: string | null;
  chunkText: string | null;
  rawVersionId: number | null;
}

export interface WorldCentralChatRecord {
  externalId: string;
  collectionId: string;
  titleSearch: string | null;
  chunkText: string;
  rawVersionId: number | null;
}

export class WorldCentralDataItemRepository extends Neo4jTool {
  public async getCollectionCounts(): Promise<WorldCentralCollectionCount[]> {
    return this.withSession(async (session) => {
      const result = await session.run(`
        MATCH (d:DataItem)
        WHERE d.source = 'world-central'
        OPTIONAL MATCH (d)-[:HAS_CHUNK]->(c:Chunk)
        RETURN
          d.collectionId AS collectionId,
          count(DISTINCT d) AS dataItems,
          count(DISTINCT c) AS chunks
        ORDER BY collectionId
      `);

      return result.records.map((record) => ({
        collectionId: this.toNullableString(record.get('collectionId')),
        dataItems: this.toSafeNumber(record.get('dataItems')) ?? 0,
        chunks: this.toSafeNumber(record.get('chunks')) ?? 0
      }));
    });
  }

  public async getChunkSamples(
    collectionId: string,
    limit: number = 20
  ): Promise<WorldCentralChunkSample[]> {
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 20;

    return this.withSession(async (session) => {
      const result = await session.run(
        `
        MATCH (d:DataItem)-[h:HAS_CHUNK]->(c:Chunk)
        WHERE d.source = 'world-central'
          AND d.collectionId = $collectionId
        RETURN
          d.externalId AS externalId,
          d.collectionId AS collectionId,
          d.titleSearch AS titleSearch,
          c.text AS chunkText,
          d.rawVersionId AS rawVersionId
        ORDER BY d.createdAtUtc DESC, h.i ASC
        LIMIT toInteger($limit)
        `,
        { collectionId, limit: safeLimit }
      );

      return result.records.map((record) => ({
        externalId: this.toNullableString(record.get('externalId')),
        collectionId: this.toNullableString(record.get('collectionId')),
        titleSearch: this.toNullableString(record.get('titleSearch')),
        chunkText: this.toNullableString(record.get('chunkText')),
        rawVersionId: this.toSafeNumber(record.get('rawVersionId'))
      }));
    });
  }

  public async getChatRecordCandidates(
    collectionId: string,
    limit: number = 5
  ): Promise<WorldCentralChatRecord[]> {
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 5;

    return this.withSession(async (session) => {
      const result = await session.run(
        `
        MATCH (d:DataItem)-[h:HAS_CHUNK]->(c:Chunk)
        WHERE d.source = 'world-central'
          AND d.collectionId = $collectionId
          AND d.externalId IS NOT NULL
          AND trim(toString(d.externalId)) <> ''
          AND c.text IS NOT NULL
          AND trim(toString(c.text)) <> ''
        RETURN
          d.externalId AS externalId,
          d.collectionId AS collectionId,
          d.titleSearch AS titleSearch,
          c.text AS chunkText,
          d.rawVersionId AS rawVersionId
        ORDER BY d.createdAtUtc DESC, h.i ASC
        LIMIT toInteger($limit)
        `,
        { collectionId, limit: safeLimit }
      );

      return result.records
        .map((record) => {
          const externalId = this.toNullableString(record.get('externalId'));
          const actualCollectionId = this.toNullableString(record.get('collectionId'));
          const chunkText = this.toNullableString(record.get('chunkText'));
          if (!externalId || !actualCollectionId || !chunkText?.trim()) {
            return null;
          }

          return {
            externalId,
            collectionId: actualCollectionId,
            titleSearch: this.toNullableString(record.get('titleSearch')),
            chunkText: chunkText.trim(),
            rawVersionId: this.toSafeNumber(record.get('rawVersionId'))
          };
        })
        .filter((row): row is WorldCentralChatRecord => row !== null);
    });
  }

  private toNullableString(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    return String(value);
  }
}
