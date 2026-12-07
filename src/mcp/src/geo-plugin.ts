import type { McpFeaturePlugin, McpQueryEnvelope } from './types';

export type GeoPlaceResult = {
  id: string;
  name: string;
  location: readonly [number, number];
  categories?: readonly string[];
  address?: string;
  confidence?: number;
  metadata?: Record<string, unknown>;
};

export type WaystoneMcpGeoContext = {
  placeSearch?: (args: {
    query?: string;
    near?: readonly [number, number];
    radiusMeters?: number;
    categories?: readonly string[];
    limit?: number;
  }) => Promise<readonly GeoPlaceResult[]> | readonly GeoPlaceResult[];
  reverseGeocode?: (args: {
    near: readonly [number, number];
    limit?: number;
  }) => Promise<unknown> | unknown;
  coverage?: (args: {
    near?: readonly [number, number];
  }) => Promise<unknown> | unknown;
};

function position(value: unknown): readonly [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  if (typeof value[0] !== 'number' || typeof value[1] !== 'number') return undefined;
  return [value[0], value[1]];
}

function envelope<T>(
  contextSource: string,
  results: readonly T[],
  coverage?: unknown,
): McpQueryEnvelope<T> {
  return {
    results,
    source: contextSource,
    trust: 'unsigned',
    coverage: coverage as McpQueryEnvelope<T>['coverage'],
    fallback: 'none',
  };
}

export function createWaystoneGeoMcpPlugin(
  context: WaystoneMcpGeoContext,
  source = 'spatialite',
): McpFeaturePlugin {
  return {
    name: 'waystone-geo',
    tools: [
      {
        name: 'map.search',
        description: 'Search locally indexed Waystone places',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            near: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
            radiusMeters: { type: 'number', minimum: 0 },
            categories: { type: 'array', items: { type: 'string' } },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 8 },
          },
        },
        handler: async (args) => {
          if (!context.placeSearch) {
            return envelope(source, []);
          }
          const results = await context.placeSearch({
            query: typeof args.query === 'string' ? args.query : undefined,
            near: position(args.near),
            radiusMeters: typeof args.radiusMeters === 'number' ? args.radiusMeters : undefined,
            categories: Array.isArray(args.categories) ? args.categories as readonly string[] : undefined,
            limit: typeof args.limit === 'number' ? args.limit : 8,
          });
          return envelope(source, results);
        },
      },
      {
        name: 'map.reverseGeocode',
        description: 'Resolve a local coordinate to address and region candidates',
        inputSchema: {
          type: 'object',
          properties: {
            near: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 8 },
          },
          required: ['near'],
        },
        handler: async (args) => {
          const near = position(args.near);
          if (!near) {
            throw new Error('map.reverseGeocode requires near as [longitude, latitude]');
          }
          if (!context.reverseGeocode) {
            return envelope(source, []);
          }
          const result = await context.reverseGeocode({
            near,
            limit: typeof args.limit === 'number' ? args.limit : 8,
          });
          return envelope(source, Array.isArray(result) ? result : [result]);
        },
      },
      {
        name: 'map.coverage',
        description: 'Report available offline regional coverage',
        inputSchema: {
          type: 'object',
          properties: {
            near: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
          },
        },
        handler: async (args) => {
          if (!context.coverage) {
            return envelope(source, [], { regions: [], completeness: 0 });
          }
          const near = position(args.near);
          const result = await context.coverage({ near });
          return envelope(source, [], result);
        },
      },
    ],
  };
}
