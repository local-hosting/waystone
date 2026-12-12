import { describe, expect, it, vi } from 'vitest';
import {
  MapCapabilityError,
  createMapRuntime,
  type MapDocument,
  type MapProviderAdapter,
} from '../../utils/map-runtime';

function document(): MapDocument {
  return {
    id: 'test-map',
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

describe('map runtime', () => {
  it('executes commands headlessly and emits normalized events', async () => {
    const runtime = createMapRuntime({ document: document(), mode: 'headless' });
    const listener = vi.fn();
    runtime.subscribe(listener);

    await runtime.execute(
      {
        type: 'camera.set',
        camera: {
          center: [-86, 38],
          zoom: 8,
          pitch: 20,
          bearing: 10,
        },
      },
      { source: 'mcp', correlationId: 'agent-1' },
    );

    expect(runtime.getSnapshot().camera.center).toEqual([-86, 38]);
    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0]![0]).toMatchObject({
      type: 'camera.set',
      mapId: 'test-map',
      source: 'mcp',
      correlationId: 'agent-1',
    });
  });

  it('fits bounds without provider-specific SDK calls', async () => {
    const runtime = createMapRuntime({
      document: document(),
      mode: 'headless',
      viewportSize: { width: 1000, height: 800 },
    });

    await runtime.execute({
      type: 'camera.fitBounds',
      bounds: [-86, 37, -84, 39],
      padding: 40,
      immediate: true,
    });

    const camera = runtime.getSnapshot().camera;
    expect(camera.center[0]).toBe(-85);
    expect(camera.center[1]).toBe(38);
    expect(camera.zoom).toBeGreaterThan(0);
  });

  it('checks provider capabilities and preserves state across provider swaps', async () => {
    const providerA: MapProviderAdapter = {
      id: 'provider-a',
      capabilities: ['camera', 'selection', 'layers', 'sources'],
    };
    const providerB: MapProviderAdapter = {
      id: 'provider-b',
      capabilities: ['camera', 'selection', 'layers', 'sources'],
    };
    const runtime = createMapRuntime({
      document: document(),
      mode: 'ui',
      provider: 'provider-a',
      providers: [providerA, providerB],
    });
    const listener = vi.fn();
    runtime.subscribe(listener);

    await runtime.execute({
      type: 'selection.set',
      selection: { id: 'place-1', kind: 'place', coordinates: [-86, 38] },
    });
    await runtime.execute({ type: 'provider.set', provider: 'provider-b' });

    const snapshot = runtime.getSnapshot();
    expect(snapshot.provider).toBe('provider-b');
    expect(snapshot.selection?.id).toBe('place-1');
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'provider.set',
        source: 'headless',
        patch: { provider: 'provider-b' },
        before: expect.objectContaining({ provider: 'provider-a' }),
        after: expect.objectContaining({ provider: 'provider-b' }),
      }),
    );
  });

  it('throws an explicit capability error', async () => {
    const runtime = createMapRuntime({
      document: document(),
      mode: 'ui',
      provider: 'camera-only',
      providers: [{ id: 'camera-only', capabilities: ['camera'] }],
    });

    await expect(runtime.execute({
      type: 'selection.set',
      selection: { id: 'place-1' },
    })).rejects.toBeInstanceOf(MapCapabilityError);
  });

  it('supports undo', async () => {
    const runtime = createMapRuntime({ document: document(), mode: 'headless' });
    await runtime.execute({
      type: 'theme.set',
      theme: 'dark',
    });
    expect(runtime.getSnapshot().theme).toBe('dark');

    await runtime.undo({ source: 'mcp' });
    expect(runtime.getSnapshot().theme).toBe('light');
  });

  it('undo reverses the last camera transaction and ignores an unchanged sync', async () => {
    const runtime = createMapRuntime({ document: document(), mode: 'headless' });
    const moved = { center: [-122.3321, 47.6062] as [number, number], zoom: 12, pitch: 0, bearing: 0 };
    await runtime.execute({ type: 'camera.set', camera: moved });
    await runtime.execute({
      type: 'camera.set',
      camera: { ...moved, at: Date.now() },
    }, { source: 'sync' });

    await runtime.undo({ source: 'mcp' });
    expect(runtime.getSnapshot().camera.center).toEqual(document().camera.center);
  });

  it('applies a changed sync without burying the previous undo', async () => {
    const runtime = createMapRuntime({ document: document(), mode: 'headless' });
    await runtime.execute({ type: 'theme.set', theme: 'dark' });
    await runtime.execute({
      type: 'camera.set',
      camera: { center: [-122.3321, 47.6062], zoom: 12, pitch: 0, bearing: 0 },
    }, { source: 'sync' });

    expect(runtime.getSnapshot().camera.center).toEqual([-122.3321, 47.6062]);
    expect(runtime.getSnapshot().theme).toBe('dark');

    await runtime.undo({ source: 'mcp' });
    expect(runtime.getSnapshot().theme).toBe('light');
  });
});
