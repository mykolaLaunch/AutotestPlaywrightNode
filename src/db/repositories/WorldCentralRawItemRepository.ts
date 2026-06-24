import { DBTool } from '../DBTool';

export interface WorldCentralScopeRow {
  id: number;
  instance_id: number | null;
  scope_type: string;
  scope_external_id: string;
  name: string | null;
  is_removed: boolean | null;
}

export interface WorldCentralRawItemRow {
  id: number;
  tenant_id: string | null;
  source: string;
  source_account: string | null;
  external_id: string | null;
  instance_id: number | null;
  scope_id: number | null;
  scope_external_id: string | null;
  created_utc: string | null;
  updated_utc: string | null;
}

export class WorldCentralRawItemRepository extends DBTool {
  public async getEndpointScopes(): Promise<WorldCentralScopeRow[]> {
    const sql = `
      SELECT
        id,
        instance_id,
        scope_type,
        scope_external_id,
        scope_name AS name,
        NULL::boolean AS is_removed
      FROM ops.data_scope
      WHERE scope_type = 'worldcentral_endpoint'
      ORDER BY scope_external_id
    `;
    return this.selectAction<WorldCentralScopeRow>(sql);
  }

  public async getRawItems(limit: number = 100): Promise<WorldCentralRawItemRow[]> {
    const safeLimit = this.toSafeLimit(limit);
    const sql = `
      SELECT
        ri.id,
        NULL::text AS tenant_id,
        ri.source,
        ri.source_account,
        ri.external_id,
        ri.instance_id,
        NULL::bigint AS scope_id,
        NULL::text AS scope_external_id,
        ri.created_utc,
        ri.updated_utc
      FROM raw.raw_item AS ri
      WHERE ri.source = 'world-central'
      ORDER BY ri.created_utc DESC
      LIMIT ${safeLimit}
    `;
    return this.selectAction<WorldCentralRawItemRow>(sql);
  }

  public async supportsRawItemEndpointScopeLinkage(): Promise<boolean> {
    const sql = `
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'raw'
        AND table_name = 'raw_item'
        AND column_name = 'scope_id'
      LIMIT 1
    `;
    const rows = await this.selectAction<{ column_name: string }>(sql);
    return rows.length > 0;
  }

  public async getRawItemsByScopeExternalId(
    scopeExternalId: string,
    limit: number = 100
  ): Promise<WorldCentralRawItemRow[]> {
    const safeScope = scopeExternalId.replace(/'/g, "''");
    const safeLimit = this.toSafeLimit(limit);
    const sql = `
      SELECT
        ri.id,
        ri.tenant_id,
        ri.source,
        ri.source_account,
        ri.external_id,
        ri.instance_id,
        ri.scope_id,
        ds.scope_external_id,
        ri.created_utc,
        ri.updated_utc
      FROM raw.raw_item AS ri
      JOIN ops.data_scope AS ds ON ds.id = ri.scope_id
      WHERE ri.source = 'world-central'
        AND ds.scope_type = 'worldcentral_endpoint'
        AND ds.scope_external_id = '${safeScope}'
      ORDER BY ri.created_utc DESC
      LIMIT ${safeLimit}
    `;
    return this.selectAction<WorldCentralRawItemRow>(sql);
  }

  private toSafeLimit(limit: number): number {
    return Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 100;
  }
}
