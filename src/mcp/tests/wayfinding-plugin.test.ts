import { describe, expect, it, vi } from 'vitest';
import { McpFeatureRegistry } from '../src/registry';
import { WaystoneMcpServer } from '../src/server';
import { createWaystoneWayfindingMcpPlugin } from '../src/wayfinding-plugin';
import type { IsochroneRequest, WayfindingRequest } from '@local-hosting/waystone/service/wayfinding';

const geometry = {
  type: 'FeatureCollection' as const,
  features: [{
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: [[-74, 40], [-73, 41]] },
    properties: {},
  }],
};

function server() {
  const directions = vi.fn(async (request: WayfindingRequest) => ({
    geometry,
    provider: 'composite:directions',
    request,
  }));
  const isochrone = vi.fn(async (request: IsochroneRequest) => ({
    geometry,
    timeMinutes: request.timeMinutes,
    provider: 'composite:isochrone',
  }));
  const registry = new McpFeatureRegistry();
  registry.register(createWaystoneWayfindingMcpPlugin({ directions, isochrone }));
  return { server: new WaystoneMcpServer(registry), directions, isochrone };
}

describe('Waystone wayfinding MCP plugin', () => {
  it('lists route and isochrone tools and returns provider-neutral envelopes', async () => {
    const { server: mcp, directions, isochrone } = server();
    const listed = await mcp.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
    });
    expect(listed).toMatchObject({
      tools: expect.arrayContaining([
        expect.objectContaining({ name: 'map.directions' }),
        expect.objectContaining({ name: 'map.isochrone' }),
      ]),
    });

    const route = await mcp.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.directions',
        arguments: { waypoints: [[-74, 40], [-73, 41]], mode: 'walking' },
      },
    });
    expect(route).toMatchObject({
      content: [{
        type: 'text',
        text: expect.stringContaining('"source":"waystone-service"'),
      }],
    });
    expect(directions).toHaveBeenCalledWith({
      waypoints: [[-74, 40], [-73, 41]],
      mode: 'walking',
    });

    const area = await mcp.handle({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'map.isochrone',
        arguments: { origin: [-74, 40], timeMinutes: [15, 30], mode: 'cycling' },
      },
    });
    expect(area).toMatchObject({
      content: [{
        type: 'text',
        text: expect.stringContaining('"timeMinutes":[15,30]'),
      }],
    });
    expect(isochrone).toHaveBeenCalledWith({
      origin: [-74, 40],
      timeMinutes: [15, 30],
      mode: 'cycling',
      render: 'polygon',
    });
  });

  it('rejects invalid coordinates, modes, and isochrone durations', async () => {
    const { server: mcp } = server();
    await expect(mcp.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'map.directions',
        arguments: { waypoints: [[-74, 40], [181, 41]] },
      },
    })).rejects.toThrow('WGS84 waypoints');

    await expect(mcp.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.directions',
        arguments: { waypoints: [[-74, 40], [-73, 41]], mode: 'flying' },
      },
    })).rejects.toThrow('mode must be one of');

    await expect(mcp.handle({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'map.isochrone',
        arguments: { origin: [-74, 40], timeMinutes: [0] },
      },
    })).rejects.toThrow('positive finite number');
  });
});
