import { isIsochroneTravelMode } from '@local-hosting/waystone/core/isochrone';
import type { McpFeaturePlugin, McpQueryEnvelope } from './types';

export type WayfindingRequest = {
  waypoints: [number, number][];
  mode: 'driving' | 'walking' | 'cycling';
  alternatives?: boolean;
  departureTime?: string;
};

export type WayfindingRoute = {
  geometry: unknown | null;
  durationSeconds?: number;
  distanceMeters?: number;
  provider?: string;
  raw?: unknown;
};

export type IsochroneRequest = {
  origin: [number, number];
  timeMinutes: number[];
  mode: 'driving' | 'walking' | 'cycling';
  render: 'polygon' | 'h3';
  h3Resolution?: number;
};

export type IsochroneResult = {
  geometry: unknown | null;
  timeMinutes: number[];
  provider?: string;
  raw?: unknown;
};

export type WaystoneMcpWayfindingContext = {
  directions: (request: WayfindingRequest) => Promise<WayfindingRoute> | WayfindingRoute;
  isochrone: (request: IsochroneRequest) => Promise<IsochroneResult> | IsochroneResult;
};

function coordinate(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const [lng, lat] = value;
  if (
    typeof lng !== 'number' ||
    typeof lat !== 'number' ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    return undefined;
  }
  return [lng, lat];
}

function waypoints(value: unknown): [number, number][] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined;
  const points: [number, number][] = [];
  for (const valuePoint of value) {
    const point = coordinate(valuePoint);
    if (!point) return undefined;
    points.push(point);
  }
  return points;
}

function travelMode(value: unknown): WayfindingRequest['mode'] {
  if (value === undefined) return 'driving';
  if (!isIsochroneTravelMode(value)) {
    throw new Error('mode must be one of: driving, walking, cycling');
  }
  return value;
}

function envelope<T>(source: string, result: T): McpQueryEnvelope<T> {
  return {
    results: [result],
    source,
    trust: 'unsigned',
    fallback: 'none',
  };
}

export function createWaystoneWayfindingMcpPlugin(
  context: WaystoneMcpWayfindingContext,
  source = 'waystone-service',
): McpFeaturePlugin {
  return {
    name: 'waystone-wayfinding',
    tools: [
      {
        name: 'map.directions',
        description: 'Calculate a provider-neutral route between WGS84 waypoints',
        inputSchema: {
          type: 'object',
          properties: {
            waypoints: {
              type: 'array',
              items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
              minItems: 2,
            },
            mode: { type: 'string', enum: ['driving', 'walking', 'cycling'], default: 'driving' },
            alternatives: { type: 'boolean', default: false },
          },
          required: ['waypoints'],
        },
        handler: async (args) => {
          const points = waypoints(args.waypoints);
          if (!points) {
            throw new Error('map.directions requires at least two WGS84 waypoints as [longitude, latitude]');
          }
          if (args.alternatives !== undefined && typeof args.alternatives !== 'boolean') {
            throw new Error('alternatives must be a boolean');
          }
          const request: WayfindingRequest = {
            waypoints: points,
            mode: travelMode(args.mode),
            ...(typeof args.alternatives === 'boolean'
              ? { alternatives: args.alternatives }
              : {}),
          };
          return envelope(source, await context.directions(request));
        },
      },
      {
        name: 'map.isochrone',
        description: 'Calculate travel-time geometry from a WGS84 origin',
        inputSchema: {
          type: 'object',
          properties: {
            origin: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
            timeMinutes: { type: 'array', items: { type: 'number', exclusiveMinimum: 0 }, minItems: 1 },
            mode: { type: 'string', enum: ['driving', 'walking', 'cycling'], default: 'driving' },
          },
          required: ['origin', 'timeMinutes'],
        },
        handler: async (args) => {
          const origin = coordinate(args.origin);
          if (!origin) {
            throw new Error('map.isochrone requires origin as [longitude, latitude] within WGS84 bounds');
          }
          const timeMinutes = positiveMinutes(args.timeMinutes);
          if (!timeMinutes) {
            throw new Error('timeMinutes must contain at least one positive finite number');
          }
          const request: IsochroneRequest = {
            origin,
            timeMinutes,
            mode: travelMode(args.mode),
            render: 'polygon',
          };
          return envelope(source, await context.isochrone(request));
        },
      },
    ],
  };
}

function positiveMinutes(value: unknown): number[] | undefined {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every((minutes) =>
      typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0
    )
  ) {
    return undefined;
  }
  return value;
}
