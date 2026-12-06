import { describe, expect, it } from 'vitest';
import { McpFeatureRegistry } from '../src/registry';
import type { McpFeaturePlugin } from '../src/types';

describe('McpFeatureRegistry', () => {
  it('registers tools and removes the plugin atomically', () => {
    const registry = new McpFeatureRegistry();
    registry.register({
      name: 'test',
      tools: [{
        name: 'test.echo',
        description: 'Echo a value',
        inputSchema: { type: 'object', properties: {} },
        handler: ({ value }) => ({ value }),
      }],
    });

    expect(registry.listTools().map((tool) => tool.name)).toEqual(['test.echo']);
    registry.unregister('test');
    expect(registry.getTool('test.echo')).toBeUndefined();
  });

  it('rejects duplicate tool names', () => {
    const registry = new McpFeatureRegistry();
    const plugin: McpFeaturePlugin = {
      name: 'test',
      tools: [{
        name: 'test.echo',
        description: 'Echo',
        inputSchema: { type: 'object', properties: {} },
        handler: () => null,
      }],
    };
    registry.register(plugin);
    expect(() => registry.register(plugin)).toThrow('already registered');
  });
});
