import { ValidationResult } from './ValidationResult';

export const WORLD_CENTRAL_CONNECTOR_ID = 'world-central';
export const WORLD_CENTRAL_DISPLAY_NAME = 'World Central';
export const WORLD_CENTRAL_ENDPOINTS = [
  'ports',
  'ports_visits',
  'events',
  'logbooks',
  'surveys',
  'apartments',
  'persons_residents',
  'persons_passengers',
  'operating_hours'
];

const STALE_HYPHENATED_ENDPOINTS = [
  'port-visits',
  'persons-residents',
  'persons-passengers',
  'operating-hours'
];

interface JsonSchemaParseResult {
  schema: Record<string, unknown> | null;
  errors: string[];
}

export class WorldCentralConnectorDefinitionValidator {
  public findWorldCentralDefinition(definitions: unknown[] | null): Record<string, unknown> | null {
    if (!Array.isArray(definitions)) return null;

    return (
      definitions.find((definition) => {
        if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
          return false;
        }
        const item = definition as Record<string, unknown>;
        return item.connectorId === WORLD_CENTRAL_CONNECTOR_ID || item.id === WORLD_CENTRAL_CONNECTOR_ID;
      }) as Record<string, unknown> | undefined
    ) ?? null;
  }

  public validateDefinitionExists(definition: Record<string, unknown> | null): ValidationResult {
    const errors: string[] = [];
    if (!definition) {
      errors.push(`Connector definition ${WORLD_CENTRAL_CONNECTOR_ID} was not found.`);
      return { errors };
    }

    const displayName = definition.displayName ?? definition.name;
    if (displayName !== WORLD_CENTRAL_DISPLAY_NAME) {
      errors.push(
        `${WORLD_CENTRAL_CONNECTOR_ID} expected display name "${WORLD_CENTRAL_DISPLAY_NAME}", got ${String(
          displayName
        )}.`
      );
    }

    if (!this.hasVersionMetadata(definition)) {
      errors.push(`${WORLD_CENTRAL_CONNECTOR_ID} expected version metadata to be present.`);
    }
    return { errors };
  }

  public parseSettingsJsonSchema(definition: Record<string, unknown> | null): JsonSchemaParseResult {
    const errors: string[] = [];
    if (!definition) {
      return { schema: null, errors: ['World Central definition was not available for schema parse.'] };
    }

    const settingsSchema = definition.settingsSchema;
    if (!settingsSchema || typeof settingsSchema !== 'object' || Array.isArray(settingsSchema)) {
      return { schema: null, errors: ['World Central settingsSchema should be an object.'] };
    }

    const jsonSchema = (settingsSchema as Record<string, unknown>).jsonSchema;
    if (typeof jsonSchema !== 'string' || jsonSchema.trim().length === 0) {
      return { schema: null, errors: ['World Central settingsSchema.jsonSchema should be a JSON string.'] };
    }

    try {
      const parsed = JSON.parse(jsonSchema) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { schema: null, errors: ['World Central settings JSON schema should parse to an object.'] };
      }
      return { schema: parsed as Record<string, unknown>, errors };
    } catch (err) {
      return {
        schema: null,
        errors: [
          `Failed to parse World Central settingsSchema.jsonSchema: ${
            err instanceof Error ? err.message : String(err)
          }`
        ]
      };
    }
  }

  public validateEndpointSchema(schema: Record<string, unknown> | null): ValidationResult {
    const errors: string[] = [];
    const endpoints = this.getEndpointsProperty(schema);
    if (!endpoints) {
      errors.push('World Central settings schema should contain properties.endpoints.');
      return { errors };
    }

    if (endpoints.type !== 'array') {
      errors.push(`properties.endpoints.type expected "array", got ${String(endpoints.type)}.`);
    }

    const items = endpoints.items;
    if (!items || typeof items !== 'object' || Array.isArray(items)) {
      errors.push('properties.endpoints.items should be an object.');
    } else if ((items as Record<string, unknown>).type !== 'string') {
      errors.push(
        `properties.endpoints.items.type expected "string", got ${String(
          (items as Record<string, unknown>).type
        )}.`
      );
    }

    if (endpoints.minItems !== 0) {
      errors.push(`properties.endpoints.minItems expected 0, got ${String(endpoints.minItems)}.`);
    }

    const defaults = this.readStringArray(endpoints.default);
    for (const endpoint of WORLD_CENTRAL_ENDPOINTS) {
      if (!defaults.includes(endpoint)) {
        errors.push(`properties.endpoints.default is missing endpoint "${endpoint}".`);
      }
    }
    for (const endpoint of STALE_HYPHENATED_ENDPOINTS) {
      if (defaults.includes(endpoint)) {
        errors.push(`properties.endpoints.default should not use stale endpoint "${endpoint}".`);
      }
    }

    return { errors };
  }

  public validateEndpointUi(schema: Record<string, unknown> | null): ValidationResult {
    const errors: string[] = [];
    const endpoints = this.getEndpointsProperty(schema);
    if (!endpoints) {
      errors.push('World Central settings schema should contain properties.endpoints.');
      return { errors };
    }

    const ui = endpoints['x-ui'];
    if (!ui || typeof ui !== 'object' || Array.isArray(ui)) {
      errors.push('properties.endpoints.x-ui should be an object.');
      return { errors };
    }

    const uiObject = ui as Record<string, unknown>;
    if (uiObject.widget !== 'multiselect') {
      errors.push(`properties.endpoints.x-ui.widget expected "multiselect", got ${String(uiObject.widget)}.`);
    }

    const dataSource = uiObject.dataSource;
    if (!dataSource || typeof dataSource !== 'object' || Array.isArray(dataSource)) {
      errors.push('properties.endpoints.x-ui.dataSource should be an object.');
    } else {
      const endpoint = (dataSource as Record<string, unknown>).endpoint;
      if (
        typeof endpoint !== 'string' ||
        !endpoint.includes('/admin/instances/{instanceId}/call/GetEndpoints')
      ) {
        errors.push(
          'properties.endpoints.x-ui.dataSource.endpoint should include /admin/instances/{instanceId}/call/GetEndpoints.'
        );
      }
    }

    const fallbackOptions = this.readFallbackOptions(uiObject.fallbackOptions);
    for (const option of [
      { label: 'Surveys', value: 'surveys' },
      { label: 'Apartments', value: 'apartments' },
      { label: 'Operating Hours', value: 'operating_hours' }
    ]) {
      if (!fallbackOptions.some((item) => item.label === option.label && item.value === option.value)) {
        errors.push(
          `properties.endpoints.x-ui.fallbackOptions is missing label="${option.label}", value="${option.value}".`
        );
      }
    }
    for (const endpoint of STALE_HYPHENATED_ENDPOINTS) {
      if (fallbackOptions.some((item) => item.value === endpoint)) {
        errors.push(`properties.endpoints.x-ui.fallbackOptions should not use stale value "${endpoint}".`);
      }
    }

    return { errors };
  }

  private getEndpointsProperty(schema: Record<string, unknown> | null): Record<string, unknown> | null {
    if (!schema) return null;
    const properties = schema.properties;
    if (!properties || typeof properties !== 'object' || Array.isArray(properties)) return null;
    const endpoints = (properties as Record<string, unknown>).endpoints;
    if (!endpoints || typeof endpoints !== 'object' || Array.isArray(endpoints)) return null;
    return endpoints as Record<string, unknown>;
  }

  private hasVersionMetadata(definition: Record<string, unknown>): boolean {
    const keys = ['version', 'pluginVersion', 'connectorVersion'];
    if (keys.some((key) => typeof definition[key] === 'string' && String(definition[key]).trim().length > 0)) {
      return true;
    }

    const metadata = definition.metadata;
    return Boolean(
      metadata &&
        typeof metadata === 'object' &&
        !Array.isArray(metadata) &&
        keys.some((key) => typeof (metadata as Record<string, unknown>)[key] === 'string')
    );
  }

  private readStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is string => typeof item === 'string');
  }

  private readFallbackOptions(value: unknown): Array<{ label: string; value: string }> {
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
        const option = item as Record<string, unknown>;
        if (typeof option.label !== 'string' || typeof option.value !== 'string') return null;
        return { label: option.label, value: option.value };
      })
      .filter((item): item is { label: string; value: string } => item !== null);
  }
}
