import type { McpFeaturePlugin, McpResource, McpTool } from './types';

export class McpFeatureRegistry {
  private readonly plugins = new Map<string, McpFeaturePlugin>();
  private readonly tools = new Map<string, McpTool>();
  private readonly resources = new Map<string, McpResource>();

  register(plugin: McpFeaturePlugin): void {
    if (this.plugins.has(plugin.name)) {
      throw new Error(`MCP feature plugin "${plugin.name}" is already registered`);
    }
    this.plugins.set(plugin.name, plugin);

    for (const tool of plugin.tools ?? []) {
      if (this.tools.has(tool.name)) {
        throw new Error(`MCP tool "${tool.name}" is already registered`);
      }
      this.tools.set(tool.name, tool);
    }

    for (const resource of plugin.resources ?? []) {
      if (this.resources.has(resource.uri)) {
        throw new Error(`MCP resource "${resource.uri}" is already registered`);
      }
      this.resources.set(resource.uri, resource);
    }
  }

  unregister(name: string): void {
    const plugin = this.plugins.get(name);
    if (!plugin) return;
    for (const tool of plugin.tools ?? []) this.tools.delete(tool.name);
    for (const resource of plugin.resources ?? []) this.resources.delete(resource.uri);
    this.plugins.delete(name);
  }

  listTools(): readonly McpTool[] {
    return [...this.tools.values()];
  }

  listResources(): readonly McpResource[] {
    return [...this.resources.values()];
  }

  getTool(name: string): McpTool | undefined {
    return this.tools.get(name);
  }

  getResource(uri: string): McpResource | undefined {
    return this.resources.get(uri);
  }
}
