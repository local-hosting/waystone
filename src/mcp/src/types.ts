export type JsonRpcId = string | number | null;

export type McpJsonRpcRequest = {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
};

export type McpToolInput = {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
};

export type McpTool = {
  name: string;
  description: string;
  inputSchema: McpToolInput;
  handler: (args: Record<string, unknown>) => Promise<unknown> | unknown;
};

export type McpResource = {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
  reader: (uri: string) => Promise<unknown> | unknown;
};

export type McpFeaturePlugin = {
  name: string;
  tools?: readonly McpTool[];
  resources?: readonly McpResource[];
};

export type McpCoverage = {
  regions?: readonly string[];
  completeness?: number;
  freshness?: string;
};

export type McpQueryEnvelope<T> = {
  results: readonly T[];
  source: string;
  trust: 'unsigned' | 'transport-authenticated' | 'signed' | 'verified';
  revision?: string;
  coverage?: McpCoverage;
  fallback?: 'none' | 'live';
};
