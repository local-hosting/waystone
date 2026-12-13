import { describe, expect, it, vi } from 'vitest';
import { McpFeatureRegistry } from '../src/registry';
import { WaystoneMcpServer } from '../src/server';
import {
  createWaystoneTripMcpPlugin,
  planWaystoneTrip,
  type WaystoneTripContext,
} from '../src/plan-trip';

function context(): WaystoneTripContext {
  return {
    search: vi.fn(async ({ query }) => {
      if (query === 'Lisbon') {
        return [{ id: 'lisbon', name: 'Lisbon', location: [-9.14, 38.72] as const }];
      }
      if (query === 'coffee') {
        return [{ id: 'cafe', name: 'Cafe A', location: [-9.15, 38.71] as const, address: '1 Rua' }];
      }
      if (query === 'museum') {
        return [{ id: 'museum', name: 'Museum B', location: [-9.13, 38.73] as const }];
      }
      return [];
    }),
    directions: vi.fn(async () => ({
      geometry: null,
      distanceMeters: 2400,
      durationSeconds: 900,
      provider: 'test-router',
    })),
  };
}

describe('map.planTrip', () => {
  it('searches stops around an anchor and returns a route', async () => {
    const trip = context();
    const plan = await planWaystoneTrip(trip, {
      title: 'Lisbon morning',
      intent: 'coffee and a museum',
      place: 'Lisbon',
      stopQueries: ['coffee', 'museum'],
      mode: 'walking',
    });

    expect(plan.anchor).toEqual([-9.14, 38.72]);
    expect(plan.stops.map((stop) => stop.label)).toEqual(['Cafe A', 'Museum B']);
    expect(plan.route).toMatchObject({ distanceMeters: 2400, durationSeconds: 900 });
    expect(plan.itinerary).toContain('Cafe A');
    expect(plan.itinerary).toContain('2400 m');
    expect(trip.directions).toHaveBeenCalledWith({
      waypoints: [[-9.15, 38.71], [-9.13, 38.73]],
      mode: 'walking',
    });
  });

  it('fails when no stop can be resolved', async () => {
    await expect(planWaystoneTrip(context(), {
      title: 'Empty',
      intent: 'nowhere',
      near: [-9.14, 38.72],
      stopQueries: ['missing'],
    })).rejects.toThrow('Could not resolve any stops');
  });

  it('registers map.planTrip on the MCP server', async () => {
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneTripMcpPlugin(context()));
    const server = new WaystoneMcpServer(registry);
    const listed = await server.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(JSON.stringify(listed)).toContain('map.planTrip');

    const response = await server.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.planTrip',
        arguments: {
          title: 'Lisbon morning',
          intent: 'coffee and a museum',
          place: 'Lisbon',
          stopQueries: ['coffee', 'museum'],
        },
      },
    });
    expect(response).toMatchObject({
      content: [{ type: 'text', text: expect.stringContaining('Cafe A') }],
    });
  });
});
