import type { McpFeaturePlugin, McpQueryEnvelope } from './types';

export type McpMapCamera = {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  at?: number;
};

export type McpMapSelection = {
  id: string;
  kind?: string;
  coordinates?: [number, number];
  properties?: Record<string, unknown>;
};

export type McpMapDocument = {
  id: string;
  camera: McpMapCamera;
  provider?: string;
  theme?: string;
  viewport?: unknown;
  selection?: McpMapSelection | null;
  layers: Record<string, unknown>;
  sources: Record<string, unknown>;
  metadata?: Record<string, unknown>;
};

export type McpMapCommand =
  | { type: 'camera.set'; camera: McpMapCamera; immediate?: boolean }
  | { type: 'camera.fitBounds'; bounds: [number, number, number, number]; padding?: number; immediate?: boolean }
  | { type: 'selection.set'; selection: McpMapSelection | null }
  | { type: 'selection.clear' }
  | { type: 'layer.setVisibility'; id: string; visible: boolean }
  | { type: 'layer.upsert'; layer: Record<string, unknown> & { id: string; visible: boolean } }
  | { type: 'layer.remove'; id: string }
  | { type: 'source.upsert'; source: Record<string, unknown> & { id: string; type: string } }
  | { type: 'source.remove'; id: string }
  | { type: 'theme.set'; theme: string }
  | { type: 'provider.set'; provider: string };

export type WaystoneMcpMapRuntime = {
  execute(
    command: McpMapCommand,
    options?: { source?: 'mcp'; correlationId?: string },
  ): Promise<unknown>;
  getSnapshot(): McpMapDocument;
  undo?(options?: { source?: 'mcp'; correlationId?: string }): Promise<McpMapDocument | null>;
};

export type WaystoneMcpMapContext = {
  getRuntime(mapId: string): WaystoneMcpMapRuntime | null;
};

function position(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  if (typeof value[0] !== 'number' || typeof value[1] !== 'number') return undefined;
  if (!Number.isFinite(value[0]) || !Number.isFinite(value[1])) return undefined;
  return [value[0], value[1]];
}

function bounds(value: unknown): [number, number, number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 4) return undefined;
  if (!value.every((entry) => typeof entry === 'number' && Number.isFinite(entry))) return undefined;
  return [value[0] as number, value[1] as number, value[2] as number, value[3] as number];
}

function mapId(args: Record<string, unknown>): string {
  if (typeof args.mapId === 'string' && args.mapId.trim()) return args.mapId.trim();
  return 'default';
}

function correlationId(args: Record<string, unknown>): string | undefined {
  return typeof args.correlationId === 'string' && args.correlationId.trim()
    ? args.correlationId.trim()
    : undefined;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function mapEnvelope<T>(results: readonly T[], source: string): McpQueryEnvelope<T> {
  return {
    results,
    source,
    trust: 'unsigned',
    fallback: 'none',
  };
}

export function createWaystoneMapMcpPlugin(
  context: WaystoneMcpMapContext,
): McpFeaturePlugin {
  function runtimeFor(args: Record<string, unknown>): WaystoneMcpMapRuntime {
    const runtime = context.getRuntime(mapId(args));
    if (!runtime) throw new Error(`Unknown MCP map "${mapId(args)}"`);
    return runtime;
  }

  return {
    name: 'waystone-map',
    tools: [
      {
        name: 'map.read',
        description: 'Read the provider-neutral Waystone map document',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => {
          const id = mapId(args);
          const document = runtimeFor(args).getSnapshot();
          return mapEnvelope([document], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.setCamera',
        description: 'Move a Waystone map camera',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            center: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 },
            zoom: { type: 'number' },
            pitch: { type: 'number', default: 0 },
            bearing: { type: 'number', default: 0 },
            immediate: { type: 'boolean', default: false },
          },
          required: ['center', 'zoom'],
        },
        handler: async (args) => {
          const center = position(args.center);
          if (!center) throw new Error('map.setCamera requires center as [longitude, latitude]');
          if (typeof args.zoom !== 'number' || !Number.isFinite(args.zoom)) {
            throw new Error('map.setCamera requires a finite zoom');
          }
          const runtime = runtimeFor(args);
          const before = runtime.getSnapshot();
          await runtime.execute({
            type: 'camera.set',
            immediate: args.immediate === true,
            camera: {
              center,
              zoom: args.zoom,
              pitch: finiteNumber(args.pitch, before.camera.pitch),
              bearing: finiteNumber(args.bearing, before.camera.bearing),
            },
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.fitBounds',
        description: 'Fit a Waystone map to viewport bounds',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            bounds: { type: 'array', items: { type: 'number' }, minItems: 4, maxItems: 4 },
            padding: { type: 'number', minimum: 0, maximum: 256, default: 24 },
            immediate: { type: 'boolean', default: false },
          },
          required: ['bounds'],
        },
        handler: async (args) => {
          const fittedBounds = bounds(args.bounds);
          if (!fittedBounds) {
            throw new Error('map.fitBounds requires bounds as [west, south, east, north]');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'camera.fitBounds',
            bounds: fittedBounds,
            padding: typeof args.padding === 'number' ? args.padding : 24,
            immediate: args.immediate === true,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.select',
        description: 'Set a Waystone map selection',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            selection: { type: 'object' },
          },
          required: ['selection'],
        },
        handler: async (args) => {
          if (!args.selection || typeof args.selection !== 'object' || Array.isArray(args.selection)) {
            throw new Error('map.select requires a selection object');
          }
          const selection = args.selection as McpMapSelection;
          if (typeof selection.id !== 'string' || !selection.id.trim()) {
            throw new Error('map.select selection requires an id');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'selection.set',
            selection,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.clearSelection',
        description: 'Clear a Waystone map selection',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
          },
        },
        handler: async (args) => {
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'selection.clear',
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.setLayerVisibility',
        description: 'Show or hide a Waystone map layer',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            id: { type: 'string' },
            visible: { type: 'boolean' },
          },
          required: ['id', 'visible'],
        },
        handler: async (args) => {
          if (typeof args.id !== 'string' || !args.id.trim()) {
            throw new Error('map.setLayerVisibility requires id');
          }
          if (typeof args.visible !== 'boolean') {
            throw new Error('map.setLayerVisibility requires visible');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'layer.setVisibility',
            id: args.id,
            visible: args.visible,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.setTheme',
        description: 'Set the Waystone map theme',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            theme: { type: 'string' },
          },
          required: ['theme'],
        },
        handler: async (args) => {
          if (typeof args.theme !== 'string' || !args.theme.trim()) {
            throw new Error('map.setTheme requires theme');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'theme.set',
            theme: args.theme,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.setProvider',
        description: 'Switch a Waystone map provider',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            provider: { type: 'string' },
          },
          required: ['provider'],
        },
        handler: async (args) => {
          if (typeof args.provider !== 'string' || !args.provider.trim()) {
            throw new Error('map.setProvider requires provider');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'provider.set',
            provider: args.provider,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.upsertLayer',
        description: 'Create or replace a Waystone map layer',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            layer: { type: 'object' },
          },
          required: ['layer'],
        },
        handler: async (args) => {
          if (!args.layer || typeof args.layer !== 'object' || Array.isArray(args.layer)) {
            throw new Error('map.upsertLayer requires a layer object');
          }
          const layer = args.layer as Record<string, unknown> & { id?: unknown; visible?: unknown };
          if (typeof layer.id !== 'string' || !layer.id.trim()) {
            throw new Error('map.upsertLayer requires layer.id');
          }
          if (typeof layer.visible !== 'boolean') {
            throw new Error('map.upsertLayer requires layer.visible');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'layer.upsert',
            layer: layer as Record<string, unknown> & { id: string; visible: boolean },
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.removeLayer',
        description: 'Remove a Waystone map layer',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            id: { type: 'string' },
          },
          required: ['id'],
        },
        handler: async (args) => {
          if (typeof args.id !== 'string' || !args.id.trim()) {
            throw new Error('map.removeLayer requires id');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'layer.remove',
            id: args.id,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.upsertSource',
        description: 'Create or replace a Waystone map source',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            source: { type: 'object' },
          },
          required: ['source'],
        },
        handler: async (args) => {
          if (!args.source || typeof args.source !== 'object' || Array.isArray(args.source)) {
            throw new Error('map.upsertSource requires a source object');
          }
          const source = args.source as Record<string, unknown> & { id?: unknown; type?: unknown };
          if (typeof source.id !== 'string' || !source.id.trim()) {
            throw new Error('map.upsertSource requires source.id');
          }
          if (typeof source.type !== 'string' || !source.type.trim()) {
            throw new Error('map.upsertSource requires source.type');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'source.upsert',
            source: source as Record<string, unknown> & { id: string; type: string },
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.removeSource',
        description: 'Remove a Waystone map source',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
            id: { type: 'string' },
          },
          required: ['id'],
        },
        handler: async (args) => {
          if (typeof args.id !== 'string' || !args.id.trim()) {
            throw new Error('map.removeSource requires id');
          }
          const runtime = runtimeFor(args);
          await runtime.execute({
            type: 'source.remove',
            id: args.id,
          }, {
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope([runtime.getSnapshot()], 'waystone-map-runtime');
        },
      },
      {
        name: 'map.undo',
        description: 'Undo the latest Waystone map command',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            correlationId: { type: 'string' },
          },
        },
        handler: async (args) => {
          const runtime = runtimeFor(args);
          if (!runtime.undo) {
            throw new Error(`Map "${mapId(args)}" does not support undo`);
          }
          const document = await runtime.undo({
            source: 'mcp',
            correlationId: correlationId(args),
          });
          return mapEnvelope(document ? [document] : [], 'waystone-map-runtime');
        },
      },
    ],
  };
}
