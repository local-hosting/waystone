import { describe, expect, it } from 'vitest';
import type { MapDocument } from '../../../utils/map-runtime';
import { createMapSession } from '../../../utils/map-session';
import {
  createMemoryMapPersistPort,
  createMemoryMapUrlPort,
} from '../../../utils/map-session/ports/memory-map-ports';

function document(): MapDocument {
  return {
    id: 'camera-map',
    camera: {
      center: [-74, 40.7],
      zoom: 12,
      pitch: 4,
      bearing: 8,
    },
    layers: {},
    sources: {},
  };
}

describe('camera intents', () => {
  it('focuses coordinates while keeping pitch and bearing', async () => {
    const session = createMapSession({ document: document() });
    await session.dispatch({
      type: 'camera.focus',
      coordinates: [-73.5, 40.8],
      options: { zoom: 14, immediate: true },
    });
    expect(session.getState().camera).toMatchObject({
      center: [-73.5, 40.8],
      zoom: 14,
      pitch: 4,
      bearing: 8,
    });
    session.dispose();
  });

  it('syncs camera and viewport from the view', async () => {
    const url = createMemoryMapUrlPort();
    const session = createMapSession({ document: document(), ports: { url } });
    await session.dispatch({
      type: 'camera.sync',
      camera: { center: [-75, 41], zoom: 10, pitch: 0, bearing: 0 },
      viewport: { west: -76, south: 40, east: -74, north: 42 },
    });
    expect(session.getState().camera.center).toEqual([-75, 41]);
    expect(session.getState().viewport).toEqual({
      west: -76,
      south: 40,
      east: -74,
      north: 42,
    });
    expect(url.camera?.center).toEqual([-75, 41]);
    session.dispose();
  });

  it('restores URL camera ahead of persisted camera and keeps saved persist state', async () => {
    const persist = createMemoryMapPersistPort({
      cameras: {
        'camera-map': { center: [-70, 39], zoom: 6, pitch: 0, bearing: 0 },
      },
    });
    const url = createMemoryMapUrlPort({
      center: [-80, 35],
      zoom: 7,
      pitch: 1,
      bearing: 2,
    });
    const session = createMapSession({ document: document(), ports: { persist, url } });
    await session.hydrate();
    expect(session.getState().camera.center).toEqual([-80, 35]);
    expect(session.getState().savedCamera?.center).toEqual([-70, 39]);
    expect(session.getState().viewDirty).toBe(true);
    session.dispose();
  });
});
