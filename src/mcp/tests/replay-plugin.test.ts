import { describe, expect, it, vi } from 'vitest';
import {
  createWaystoneReplayMcpPlugin,
  type WaystoneMcpReplayControl,
  type WaystoneMcpReplayLoad,
} from '../src/replay-plugin';
import { McpFeatureRegistry } from '../src/registry';
import { WaystoneMcpServer } from '../src/server';

function control(): WaystoneMcpReplayControl {
  const status = {
    recording: false,
    playback: 'idle',
    frames: 2,
    encoding: 'tm2.example',
  };
  return {
    record: vi.fn(() => {
      status.recording = true;
    }),
    stop: vi.fn(() => {
      status.recording = false;
    }),
    play: vi.fn(() => {
      status.playback = 'playing';
    }),
    pause: vi.fn(() => {
      status.playback = 'paused';
    }),
    load: vi.fn((input: WaystoneMcpReplayLoad) => {
      status.encoding = typeof input === 'string' ? input : JSON.stringify(input);
      status.playback = 'idle';
    }),
    status: () => status,
  };
}

describe('replay mcp plugin', () => {
  it('records and plays through the map replay tools', async () => {
    const replay = control();
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneReplayMcpPlugin({
      getReplay: (mapId) => mapId === 'main' ? replay : null,
    }));
    const server = new WaystoneMcpServer(registry);

    const listed = await server.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const names = (listed as { tools: { name: string }[] }).tools.map((tool) => tool.name);
    expect(names).toEqual([
      'map.replay.record',
      'map.replay.stop',
      'map.replay.play',
      'map.replay.pause',
      'map.replay.load',
      'map.replay.read',
    ]);

    const recorded = await server.handle({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'map.replay.record', arguments: { mapId: 'main' } },
    });
    expect(replay.record).toHaveBeenCalledOnce();
    expect(JSON.parse((recorded as { content: { text: string }[] }).content[0].text).results[0].recording).toBe(true);

    await server.handle({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'map.replay.play', arguments: { mapId: 'main' } },
    });
    expect(replay.play).toHaveBeenCalledOnce();
    expect(replay.status().playback).toBe('playing');

    await server.handle({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'map.replay.load', arguments: { mapId: 'main', encoding: 'tm2.example' } },
    });
    expect(replay.load).toHaveBeenCalledWith('tm2.example');
    expect(replay.status().encoding).toBe('tm2.example');

    const route = [[-74, 40.7], [-73.9, 40.8]];
    await server.handle({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'map.replay.load', arguments: { mapId: 'main', source: route } },
    });
    expect(replay.load).toHaveBeenCalledWith(route);

    await expect(server.handle({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'map.replay.load', arguments: { mapId: 'main' } },
    })).rejects.toThrow('requires encoding or source');
  });

  it('rejects a map with no replay control', async () => {
    const registry = new McpFeatureRegistry();
    registry.register(createWaystoneReplayMcpPlugin({
      getReplay: () => null,
    }));
    const server = new WaystoneMcpServer(registry);

    await expect(server.handle({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'map.replay.record', arguments: { mapId: 'main' } },
    })).rejects.toThrow('does not support replay');
  });
});
