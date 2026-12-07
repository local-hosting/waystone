import { McpFeatureRegistry } from './registry';
import type { McpJsonRpcRequest } from './types';

export type McpServerResult = {
  protocolVersion: '2024-11-05';
  capabilities: {
    tools: Record<string, never>;
    resources: Record<string, never>;
  };
  serverInfo: {
    name: string;
    version: string;
  };
};

export class WaystoneMcpServer {
  constructor(
    readonly registry: McpFeatureRegistry = new McpFeatureRegistry(),
    readonly serverInfo = { name: 'waystone-mcp', version: '0.1.0' },
  ) {}

  async handle(request: McpJsonRpcRequest): Promise<unknown> {
    if (request.method === 'initialize') {
      return {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: this.serverInfo,
      } satisfies McpServerResult;
    }

    if (request.method === 'notifications/initialized') return null;

    if (request.method === 'tools/list') {
      return {
        tools: this.registry.listTools().map(({ name, description, inputSchema }) => ({
          name,
          description,
          inputSchema,
        })),
      };
    }

    if (request.method === 'resources/list') {
      return {
        resources: this.registry.listResources().map(({ uri, name, description, mimeType }) => ({
          uri,
          name,
          description,
          mimeType,
        })),
      };
    }

    if (request.method === 'tools/call') {
      const name = request.params?.name;
      if (typeof name !== 'string') throw new Error('tools/call requires params.name');
      const tool = this.registry.getTool(name);
      if (!tool) throw new Error(`Unknown MCP tool "${name}"`);
      const args = request.params?.arguments;
      const result = await tool.handler(
        args && typeof args === 'object' && !Array.isArray(args)
          ? args as Record<string, unknown>
          : {},
      );
      return {
        content: [{
          type: 'text',
          text: typeof result === 'string' ? result : JSON.stringify(result),
        }],
      };
    }

    if (request.method === 'resources/read') {
      const uri = request.params?.uri;
      if (typeof uri !== 'string') throw new Error('resources/read requires params.uri');
      const resource = this.registry.getResource(uri);
      if (!resource) throw new Error(`Unknown MCP resource "${uri}"`);
      const result = await resource.reader(uri);
      return {
        contents: [{
          uri,
          mimeType: resource.mimeType ?? 'application/json',
          text: typeof result === 'string' ? result : JSON.stringify(result),
        }],
      };
    }

    throw new Error(`Unsupported MCP method "${request.method}"`);
  }

  serveStdio(input: NodeJS.ReadableStream, output: NodeJS.WritableStream): void {
    let buffer = '';
    input.setEncoding('utf8');
    input.on('data', (chunk: string) => {
      buffer += chunk;
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        let request: McpJsonRpcRequest;
        try {
          request = JSON.parse(line) as McpJsonRpcRequest;
        } catch (error) {
          output.write(`${JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: error instanceof Error ? error.message : 'Parse error' },
          })}\n`);
          continue;
        }
        void this.handle(request).then((result) => {
          if (request.id === undefined) return;
          output.write(`${JSON.stringify({
            jsonrpc: '2.0',
            id: request.id,
            result,
          })}\n`);
        }).catch((error) => {
          output.write(`${JSON.stringify({
            jsonrpc: '2.0',
            id: request.id ?? null,
            error: { code: -32603, message: error instanceof Error ? error.message : 'Internal error' },
          })}\n`);
        });
      }
    });
  }
}
