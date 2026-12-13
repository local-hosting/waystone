import type { GeoPlaceResult } from './geo-plugin';
import type { McpFeaturePlugin, McpQueryEnvelope } from './types';
import type { WayfindingRequest, WayfindingRoute } from './wayfinding-plugin';

export type TripStop = {
  label: string;
  location: readonly [number, number];
  address?: string;
  matchReason: string;
};

export type TripPlanInput = {
  title: string;
  intent: string;
  place?: string;
  near?: readonly [number, number];
  stopQueries?: readonly string[];
  mode?: WayfindingRequest['mode'];
};

export type TripPlan = {
  title: string;
  intent: string;
  anchor: readonly [number, number];
  stops: readonly TripStop[];
  route: WayfindingRoute | null;
  itinerary: string;
};

export type WaystoneTripContext = {
  search: (args: {
    query: string;
    near?: readonly [number, number];
    limit?: number;
  }) => Promise<readonly GeoPlaceResult[]> | readonly GeoPlaceResult[];
  directions: (request: WayfindingRequest) => Promise<WayfindingRoute> | WayfindingRoute;
};

function position(value: readonly [number, number] | undefined): readonly [number, number] | undefined {
  if (!value) return undefined;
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

function itinerary(plan: Pick<TripPlan, 'title' | 'intent' | 'stops' | 'route'>): string {
  const lines = [
    `Trip plan: ${plan.title}`,
    plan.intent,
    '',
    ...plan.stops.map((stop, index) => {
      const address = stop.address ? ` — ${stop.address}` : '';
      return `${index + 1}. ${stop.label}${address}`;
    }),
  ];
  if (plan.stops.length < 2) {
    lines.push('', 'Add another stop to calculate a route.');
  } else if (plan.route) {
    const parts = [
      plan.route.distanceMeters != null ? `${Math.round(plan.route.distanceMeters)} m` : null,
      plan.route.durationSeconds != null ? `${Math.round(plan.route.durationSeconds / 60)} min` : null,
    ].filter((part): part is string => part != null);
    lines.push('', parts.length > 0 ? `Route: ${parts.join(' · ')}` : 'Route geometry is ready.');
  }
  return lines.join('\n');
}

async function resolveAnchor(
  context: WaystoneTripContext,
  input: TripPlanInput,
  intent: string,
): Promise<readonly [number, number]> {
  const given = position(input.near);
  if (given) return given;
  const query = input.place?.trim() || intent;
  const matches = await context.search({ query, limit: 1 });
  const found = position(matches[0]?.location);
  if (!found) {
    throw new Error('map.planTrip requires a geocodable place or near as [longitude, latitude]');
  }
  return found;
}

export async function planWaystoneTrip(
  context: WaystoneTripContext,
  input: TripPlanInput,
): Promise<TripPlan> {
  const title = input.title.trim();
  const intent = input.intent.trim();
  if (!title || !intent) {
    throw new Error('map.planTrip requires title and intent');
  }
  const anchor = await resolveAnchor(context, input, intent);
  const queries = (input.stopQueries ?? [intent]).map((query) => query.trim()).filter(Boolean);
  const stops: TripStop[] = [];
  for (const query of queries) {
    const matches = await context.search({ query, near: anchor, limit: 1 });
    const top = matches[0];
    const location = position(top?.location);
    if (!top || !location) continue;
    stops.push({
      label: top.name,
      location,
      ...(top.address ? { address: top.address } : {}),
      matchReason: `Matched "${query}" near the trip anchor`,
    });
  }
  if (stops.length === 0) {
    throw new Error('Could not resolve any stops for this trip intent');
  }
  const mode = input.mode ?? 'driving';
  const route = stops.length >= 2
    ? await context.directions({
      waypoints: stops.map((stop) => [stop.location[0], stop.location[1]]),
      mode,
    })
    : null;
  const plan = { title, intent, anchor, stops, route, itinerary: '' };
  return { ...plan, itinerary: itinerary(plan) };
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function readNear(value: unknown): readonly [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  if (typeof value[0] !== 'number' || typeof value[1] !== 'number') return undefined;
  return position([value[0], value[1]]);
}

function readQueries(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const queries = value.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0);
  return queries.length > 0 ? queries : undefined;
}

function readMode(value: unknown): WayfindingRequest['mode'] | undefined {
  if (value === undefined) return undefined;
  if (value === 'driving' || value === 'walking' || value === 'cycling') return value;
  throw new Error('mode must be one of: driving, walking, cycling');
}

export function createWaystoneTripMcpPlugin(context: WaystoneTripContext): McpFeaturePlugin {
  return {
    name: 'waystone-trip',
    tools: [
      {
        name: 'map.planTrip',
        description: 'Plan stops around an anchor and route them. Does not store or share the map.',
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            intent: { type: 'string' },
            place: { type: 'string' },
            near: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
            stopQueries: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 8 },
            mode: { type: 'string', enum: ['driving', 'walking', 'cycling'], default: 'driving' },
          },
          required: ['title', 'intent'],
        },
        handler: async (args) => {
          const title = readString(args.title);
          const intent = readString(args.intent);
          if (!title || !intent) throw new Error('map.planTrip requires title and intent');
          const plan = await planWaystoneTrip(context, {
            title,
            intent,
            place: readString(args.place),
            near: readNear(args.near),
            stopQueries: readQueries(args.stopQueries),
            mode: readMode(args.mode),
          });
          const result: McpQueryEnvelope<TripPlan> = {
            results: [plan],
            source: 'waystone-service',
            trust: 'unsigned',
            fallback: 'none',
          };
          return result;
        },
      },
    ],
  };
}
