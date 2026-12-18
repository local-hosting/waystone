import type { McpFeaturePlugin, McpQueryEnvelope } from './types';

/** An encoding string, or any route or marker replay source the map's `load` accepts. */
export type WaystoneMcpReplayLoad = string | Record<string, unknown> | readonly unknown[];

export type WaystoneMcpReplayStatus = {
  recording: boolean;
  playback: string;
  frames: number;
  encoding: string;
};

export type WaystoneMcpReplayControl = {
  record: () => void;
  stop: () => void;
  play: () => void;
  pause: () => void;
  load: (input: WaystoneMcpReplayLoad) => void;
  status: () => WaystoneMcpReplayStatus;
};

export type WaystoneMcpReplayContext = {
  getReplay: (mapId: string) => WaystoneMcpReplayControl | null;
};

function mapId(args: Record<string, unknown>): string {
  if (typeof args.mapId === 'string' && args.mapId.trim()) return args.mapId.trim();
  return 'default';
}

function mapEnvelope<T>(results: readonly T[], source: string): McpQueryEnvelope<T> {
  return {
    results,
    source,
    trust: 'unsigned',
    fallback: 'none',
  };
}

export function createWaystoneReplayMcpPlugin(
  context: WaystoneMcpReplayContext,
): McpFeaturePlugin {
  function replayFor(args: Record<string, unknown>): WaystoneMcpReplayControl {
    const replay = context.getReplay(mapId(args));
    if (!replay) throw new Error(`Map "${mapId(args)}" does not support replay`);
    return replay;
  }

  function call(args: Record<string, unknown>, action: 'record' | 'stop' | 'play' | 'pause') {
    const replay = replayFor(args);
    replay[action]();
    return mapEnvelope([replay.status()], 'waystone-map-replay');
  }

  return {
    name: 'waystone-replay',
    tools: [
      {
        name: 'map.replay.record',
        description: 'Start recording the Waystone map as a replay track',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => call(args, 'record'),
      },
      {
        name: 'map.replay.stop',
        description: 'Stop recording the Waystone map replay',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => call(args, 'stop'),
      },
      {
        name: 'map.replay.play',
        description: 'Play the recorded Waystone map replay in sequence',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => call(args, 'play'),
      },
      {
        name: 'map.replay.pause',
        description: 'Pause Waystone map replay playback',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => call(args, 'pause'),
      },
      {
        name: 'map.replay.load',
        description:
          'Load a Waystone map replay from a tm2–tm4 encoding, or from a route or marker source: a route line, GeoJSON, or { lng, lat } markers',
        inputSchema: {
          type: 'object',
          properties: {
            mapId: { type: 'string', default: 'default' },
            encoding: { type: 'string' },
            source: {
              description: 'Route line, GeoJSON geometry or feature, marker, or list of these',
              oneOf: [{ type: 'object' }, { type: 'array' }],
            },
          },
        },
        handler: (args) => {
          const input = readLoadInput(args);
          const replay = replayFor(args);
          replay.load(input);
          return mapEnvelope([replay.status()], 'waystone-map-replay');
        },
      },
      {
        name: 'map.replay.read',
        description: 'Read the Waystone map replay status and encoding',
        inputSchema: {
          type: 'object',
          properties: { mapId: { type: 'string', default: 'default' } },
        },
        handler: (args) => mapEnvelope([replayFor(args).status()], 'waystone-map-replay'),
      },
    ],
  };
}

function readLoadInput(args: Record<string, unknown>): WaystoneMcpReplayLoad {
  if (typeof args.encoding === 'string' && args.encoding.trim()) return args.encoding.trim();
  const { source } = args;
  if (Array.isArray(source)) return source;
  if (typeof source === 'object' && source !== null) return source as Record<string, unknown>;
  throw new Error('map.replay.load requires encoding or source');
}
