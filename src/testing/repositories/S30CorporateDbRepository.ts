import { DBTool } from '../../db/DBTool';
import { Neo4jTool } from '../../neo4j/Neo4jTool';

const literal = (value: string): string => `'${value.replace(/'/g, "''")}'`;
const databaseId = (value: string): string => {
  if (!/^[1-9]\d*$/.test(value)) throw new Error('Expected a positive database ID');
  return value;
};

export interface SessionMetadata {
  id: string;
  owner_id: string;
  archived: boolean;
  total_count: string;
}

export interface MessageMetadata {
  id: string;
  session_id: string;
  total_count: string;
}

export class S30CorporateDbRepository extends DBTool {
  constructor() {
    super({ options: '-c default_transaction_read_only=on -c statement_timeout=15000',
      connectionTimeoutMillis: 10_000, query_timeout: 20_000 });
  }

  async schema(): Promise<Array<{ table_name: string; column_name: string }>> {
    return this.selectAction(`SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'chat' AND table_name IN ('session', 'message', 'message_citation', 'message_attachment', 'attachment')
      ORDER BY table_name, ordinal_position LIMIT 200`);
  }

  async sessions(ownerId: string, archived: boolean): Promise<SessionMetadata[]> {
    const order = archived ? 'updated_utc DESC, id DESC' : 'COALESCE(last_message_utc, created_utc) DESC, id DESC';
    return this.selectAction(`SELECT id::text, owner_id, archived, count(*) OVER ()::text AS total_count
      FROM chat.session WHERE owner_id = ${literal(ownerId)} AND NOT deleted AND archived = ${archived}
      ORDER BY ${order} LIMIT 5000`);
  }

  async foreignSession(ownerId: string): Promise<string | null> {
    const rows = await this.selectAction<{ id: string }>(`SELECT id::text FROM chat.session
      WHERE owner_id IS NOT NULL AND owner_id <> ${literal(ownerId)} AND NOT deleted ORDER BY id DESC LIMIT 1`);
    return rows[0]?.id ?? null;
  }

  async messageFixture(ownerId: string, sessionId?: string): Promise<string | null> {
    const rows = await this.selectAction<{ id: string }>(`SELECT s.id::text FROM chat.session s
      JOIN chat.message m ON m.session_id = s.id
      WHERE s.owner_id = ${literal(ownerId)} AND NOT s.deleted
        ${sessionId ? `AND s.id = ${databaseId(sessionId)}` : ''}
      GROUP BY s.id HAVING count(*) >= 5
        AND bool_or(EXISTS (SELECT 1 FROM chat.message_citation c WHERE c.message_id = m.id))
        AND bool_or(EXISTS (SELECT 1 FROM chat.message_attachment l JOIN chat.attachment a ON a.id = l.attachment_id
          WHERE l.message_id = m.id AND a.owner_id = ${literal(ownerId)}))
      ORDER BY count(*) DESC, s.id DESC LIMIT 1`);
    return rows[0]?.id ?? null;
  }

  async messages(sessionId: string, ownerId: string): Promise<MessageMetadata[]> {
    return this.selectAction(`SELECT m.id::text, m.session_id::text, count(*) OVER ()::text AS total_count
      FROM chat.message m JOIN chat.session s ON s.id = m.session_id
      WHERE m.session_id = ${databaseId(sessionId)} AND s.owner_id = ${literal(ownerId)} AND NOT s.deleted
      ORDER BY m.created_utc ASC, m.id ASC LIMIT 5000`);
  }

  async citations(sessionId: string, ownerId: string): Promise<Array<{ message_id: string; graph_id: string }>> {
    return this.selectAction(`SELECT c.message_id::text, c.graph_id FROM chat.message_citation c
      JOIN chat.message m ON m.id = c.message_id JOIN chat.session s ON s.id = m.session_id
      WHERE s.id = ${databaseId(sessionId)} AND s.owner_id = ${literal(ownerId)} AND c.owner_id = ${literal(ownerId)}
      ORDER BY c.message_id, c.graph_id LIMIT 20000`);
  }

  async attachments(sessionId: string, ownerId: string): Promise<Array<{ message_id: string; attachment_id: string }>> {
    return this.selectAction(`SELECT l.message_id::text, l.attachment_id::text FROM chat.message_attachment l
      JOIN chat.message m ON m.id = l.message_id JOIN chat.session s ON s.id = m.session_id
      JOIN chat.attachment a ON a.id = l.attachment_id
      WHERE s.id = ${databaseId(sessionId)} AND s.owner_id = ${literal(ownerId)}
        AND l.owner_id = ${literal(ownerId)} AND a.owner_id = ${literal(ownerId)}
      ORDER BY l.message_id, l.display_order LIMIT 20000`);
  }

  async foreignMessage(sessionId: string, ownerId: string): Promise<string | null> {
    const rows = await this.selectAction<{ id: string }>(`SELECT m.id::text FROM chat.message m
      JOIN chat.session s ON s.id = m.session_id WHERE s.owner_id = ${literal(ownerId)}
        AND NOT s.deleted AND s.id <> ${databaseId(sessionId)} ORDER BY m.id DESC LIMIT 1`);
    return rows[0]?.id ?? null;
  }

  async activeApiKeys(userId: string): Promise<number> {
    const rows = await this.selectAction<{ count: string }>(`SELECT count(*)::text AS count FROM auth.api_key
      WHERE user_id = ${literal(userId)} AND revoked_utc IS NULL`);
    return Number(rows[0].count);
  }
}

export interface HopFixture {
  source: string;
  instanceId: string | null;
  query: string;
}

export class S30GraphRepository extends Neo4jTool {
  async schema(): Promise<{ labels: string[]; relationships: string[] }> {
    return this.withSession(async (session) => session.executeRead(async (tx) => {
      const labels = await tx.run('CALL db.labels() YIELD label RETURN label LIMIT 100');
      const relationships = await tx.run('CALL db.relationshipTypes() YIELD relationshipType RETURN relationshipType LIMIT 100');
      return { labels: labels.records.map((r) => String(r.get('label'))),
        relationships: relationships.records.map((r) => String(r.get('relationshipType'))) };
    }));
  }

  async hopFixture(source: string): Promise<HopFixture | null> {
    return this.withSession(async (session) => session.executeRead(async (tx) => {
      const result = await tx.run(`MATCH (d:DataItem)-[:HAS_CHUNK]->(seed:Chunk)-[:NEXT]->(:Chunk)-[:NEXT]->(twoHop:Chunk)
        WHERE d.source = $source AND seed.embedding IS NOT NULL
          AND trim(coalesce(seed.text, '')) <> '' AND trim(coalesce(twoHop.text, '')) <> '' AND d.title IS NOT NULL
        RETURN d.source AS source, d.instanceId AS instanceId, left(seed.text, 120) AS seedText LIMIT 1`, { source });
      if (!result.records[0]) return null;
      const row = result.records[0];
      return { source: String(row.get('source')), instanceId: row.get('instanceId') == null ? null : String(row.get('instanceId')),
        query: String(row.get('seedText')) };
    }));
  }
}
