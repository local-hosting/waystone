import { describe, expect, it, vi } from 'vitest';
import type { MapDocument } from '../../../utils/map-runtime';
import { createMapSession } from '../../../utils/map-session';
import { createMemoryMapPersistPort } from '../../../utils/map-session/ports/memory-map-ports';

function document(): MapDocument {
  return {
    id: 'session-map',
    camera: {
      center: [-74.006, 40.7128],
      zoom: 12,
      pitch: 0,
      bearing: 0,
    },
    theme: 'light',
    layers: {},
    sources: {},
  };
}

describe('createMapSession', () => {
  it('exposes derived state and notifies subscribers', async () => {
    const session = createMapSession({ document: document() });
    const listener = vi.fn();
    session.subscribe(listener);

    expect(session.getState()).toMatchObject({
      mapId: 'session-map',
      viewDirty: false,
      ready: false,
      hoverId: null,
      selection: null,
      theme: 'light',
    });

    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-73.9, 40.7], zoom: 11, pitch: 0, bearing: 0 },
      immediate: true,
    });

    expect(session.getState().viewDirty).toBe(true);
    expect(session.getState().camera.center).toEqual([-73.9, 40.7]);
    expect(listener).toHaveBeenCalled();
    session.dispose();
  });

  it('saves and reverts the live camera', async () => {
    const persist = createMemoryMapPersistPort();
    const session = createMapSession({ document: document(), ports: { persist } });

    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-71, 41], zoom: 9, pitch: 10, bearing: 5 },
    });
    await session.dispatch({ type: 'camera.save' });

    expect(session.getState().viewDirty).toBe(false);
    expect(persist.cameras.get('session-map')?.center).toEqual([-71, 41]);

    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-70, 42], zoom: 8, pitch: 0, bearing: 0 },
    });
    expect(session.getState().viewDirty).toBe(true);

    await session.dispatch({ type: 'camera.revert' });
    expect(session.getState().camera.center).toEqual([-71, 41]);
    expect(session.getState().viewDirty).toBe(false);
    session.dispose();
  });

  it('keeps the previous saved camera when persist fails', async () => {
    const persist = createMemoryMapPersistPort();
    persist.saveCamera = async () => {
      throw new Error('write failed');
    };
    const session = createMapSession({ document: document(), ports: { persist } });
    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-71, 41], zoom: 9, pitch: 10, bearing: 5 },
    });
    await expect(session.dispatch({ type: 'camera.save' })).rejects.toThrow('write failed');
    expect(session.getState().savedCamera?.center).toEqual([-74.006, 40.7128]);
    expect(session.getState().viewDirty).toBe(true);
    session.dispose();
  });

  it('attaches a view, marks ready, and applies the current camera', () => {
    const session = createMapSession({ document: document() });
    const applyCamera = vi.fn();
    session.attachView({ applyCamera });
    expect(session.getState().ready).toBe(true);
    expect(applyCamera).toHaveBeenCalledWith(session.getState().camera, { immediate: true });
    session.detachView();
    expect(session.getState().ready).toBe(false);
    session.dispose();
  });

  it('rejects dispatch after dispose', async () => {
    const session = createMapSession({ document: document() });
    session.dispose();
    await expect(session.dispatch({ type: 'selection.clear' })).rejects.toThrow(
      'Map session is disposed',
    );
  });
});
