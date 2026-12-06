import { describe, expect, it, vi } from 'vitest';
import { McpFeatureRegistry } from '../src/registry';
import { WaystoneMcpServer } from '../src/server';
import {
  createWaystoneMapMcpPlugin,
  type McpMapCommand,
  type McpMapDocument,
  type WaystoneMcpMapRuntime,
} from '../src/map-plugin';

function document(): McpMapDocument {
  return {
    id: 'main',
    camera: {
      center: [-85.96812, 37.59776],
      zoom: 6.81,
      pitch: 23.1,
      bearing: 42.7,
    },
    theme: 'light',
    layers: {},
    sources: {},
  };
}

function runtime(): WaystoneMcpMapRuntime {
  let snapshot = document();
  const undo = vi.fn(async (options?: { source?: 'mcp'; correlationId?: string }) => {
    void options;
    snapshot = document();
    return snapshot;
  });
  return {
    getSnapshot: () => snapshot,
    undo,
    execute: vi.fn(async (command: McpMapCommand, options) => {
      void options;
      switch (command.type) {
        case 'camera.set':
          snapshot = { ...snapshot, camera: { ...command.camera } };
          break;
        case 'camera.fitBounds': {
          const [west, south, east, north] = command.bounds;
          snapshot = {
            ...snapshot,
            camera: {
              ...snapshot.camera,
              center: [(west + east) / 2, (south + north) / 2],
            },
          };
          break;
        }
        case 'selection.set':
          snapshot = { ...snapshot, selection: command.selection };
          break;
        case 'selection.clear':
          snapshot = { ...snapshot, selection: null };
          break;
        case 'layer.setVisibility':
          snapshot = {
            ...snapshot,
            layers: {
              ...snapshot.layers,
              [command.id]: {
                ...(snapshot.layers[command.id] as Record<string, unknown> | undefined),
                visible: command.visible,
              },
            },
          };
          break;
        case 'theme.set':
          snapshot = { ...snapshot, theme: command.theme };
          break;
        case 'provider.set':
          snapshot = { ...snapshot, provider: command.provider };
          break;
        case 'layer.upsert':
          snapshot = {
            ...snapshot,
            layers: { ...snapshot.layers, [command.layer.id]: command.layer },
          };
          break;
        case 'layer.remove': {
          const layers = { ...snapshot.layers };
          delete layers[command.id];
          snapshot = { ...snapshot, layers };
          break;
        }
        case 'source.upsert':
          snapshot = {
            ...snapshot,
            sources: { ...snapshot.sources, [command.source.id]: command.source },
          };
          break;
        case 'source.remove': {
          const sources = { ...snapshot.sources };
          delete sources[command.id];
          snapshot = { ...snapshot, sources };
          break;
        }
      }
      return { snapshot };
    }),
  };
}

describe('Waystone map MCP plugin', () => {
  it('moves the camera and includes the MCP source in runtime context', async () => {
    const mapRuntime = runtime();
    const execute = vi.mocked(mapRuntime.execute);
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneMapMcpPlugin({
      getRuntime: (mapId) => mapId === 'main' ? mapRuntime : null,
    }));
    const server = new WaystoneMcpServer(registry);

    const response = await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'map.setCamera',
        arguments: {
          mapId: 'main',
          correlationId: 'agent-1',
          center: [-86, 38],
          zoom: 8,
          pitch: 20,
          bearing: 10,
        },
      },
    });

    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'camera.set',
        camera: expect.objectContaining({ center: [-86, 38], zoom: 8 }),
      }),
      expect.objectContaining({ source: 'mcp', correlationId: 'agent-1' }),
    );
    expect(response).toMatchObject({
      content: [{ type: 'text', text: expect.stringContaining('"camera"') }],
    });
  });

  it('fits bounds and rejects unknown maps', async () => {
    const mapRuntime = runtime();
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneMapMcpPlugin({
      getRuntime: (mapId) => mapId === 'main' ? mapRuntime : null,
    }));
    const server = new WaystoneMcpServer(registry);

    await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'map.fitBounds',
        arguments: {
          mapId: 'main',
          bounds: [-86, 37, -84, 39],
          padding: 40,
        },
      },
    });
    expect(mapRuntime.getSnapshot().camera.center).toEqual([-85, 38]);

    await expect(server.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.read',
        arguments: { mapId: 'missing' },
      },
    })).rejects.toThrow('Unknown MCP map "missing"');
  });

  it('supports selection, layers, theme, provider, and undo', async () => {
    const mapRuntime = runtime();
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneMapMcpPlugin({
      getRuntime: () => mapRuntime,
    }));
    const server = new WaystoneMcpServer(registry);

    await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'map.select',
        arguments: {
          mapId: 'main',
          selection: { id: 'place-1', kind: 'place', coordinates: [-86, 38] },
        },
      },
    });
    expect(mapRuntime.getSnapshot().selection?.id).toBe('place-1');

    await server.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.setTheme',
        arguments: { mapId: 'main', theme: 'dark' },
      },
    });
    expect(mapRuntime.getSnapshot().theme).toBe('dark');

    await server.handle({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'map.undo', arguments: { mapId: 'main' } },
    });
    expect(mapRuntime.getSnapshot().theme).toBe('light');
  });
});
