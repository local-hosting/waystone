import { describe, expect, it } from 'vitest';
import { McpFeatureRegistry } from '../src/registry';
import { createWaystoneGeoMcpPlugin } from '../src/geo-plugin';
import { WaystoneMcpServer } from '../src/server';

describe('Waystone geo MCP plugin', () => {
  it('searches through an injected local provider', async () => {
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneGeoMcpPlugin({
      placeSearch: async () => [{
        id: 'place:1',
        name: 'Riverside Shelter',
        location: [-74.006, 40.7128],
        categories: ['homeless_shelter'],
      }],
    }));
    const server = new WaystoneMcpServer(registry);

    const listed = await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
    });
    expect(listed).toMatchObject({
      tools: expect.arrayContaining([
        expect.objectContaining({ name: 'map.search' }),
      ]),
    });

    const response = await server.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'map.search',
        arguments: { query: 'shelter', near: [-74.006, 40.7128] },
      },
    });
    expect(response).toMatchObject({
      content: [{
        type: 'text',
        text: expect.stringContaining('Riverside Shelter'),
      }],
    });
  });

  it('reports zero coverage without a coverage provider', async () => {
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneGeoMcpPlugin({}));
    const server = new WaystoneMcpServer(registry);
    const response = await server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'map.coverage', arguments: {} },
    });
    expect(response).toMatchObject({
      content: [{ type: 'text', text: expect.stringContaining('"completeness":0') }],
    });
  });
});
