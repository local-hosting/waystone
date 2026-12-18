import { describe, expect, it, vi } from 'vitest';
import { createMapSession } from '@local-hosting/waystone/core/map-session';
import { bindMapSessionView } from '../../../map-session/bind-map-session-view';
import { mapCameraToWsBootstrapAttrs } from '../../../map-session/camera/map-camera-bootstrap-attrs';
import { repaintMapAfterCameraJump } from '../../../map-session/camera/repaint-map-after-camera-jump';
import { projectMapScreenAnchors } from '../../../map-session/overlay/project-map-screen-anchors';
import { bindMapShellResize } from '../../../map-session/viewport/bind-map-shell-resize';

function createFakeMap() {
  const listeners = new Map<string, Set<() => void>>();
  let center = { lng: -74.006, lat: 40.7128 };
  let zoom = 12;
  let pitch = 0;
  let bearing = 0;
  const map = {
    getCenter: () => center,
    getZoom: () => zoom,
    getPitch: () => pitch,
    getBearing: () => bearing,
    jumpTo: (options: Record<string, unknown>) => {
      const next = options.center as [number, number];
      center = { lng: next[0], lat: next[1] };
      zoom = options.zoom as number;
      pitch = (options.pitch as number) ?? 0;
      bearing = (options.bearing as number) ?? 0;
    },
    easeTo: (options: Record<string, unknown>) => {
      map.jumpTo(options);
    },
    on: (event: string, handler: () => void) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(handler);
    },
    off: (event: string, handler: () => void) => {
      listeners.get(event)?.delete(handler);
    },
    emit: (event: string) => {
      for (const handler of listeners.get(event) ?? []) handler();
    },
    getBounds: () => ({
      getWest: () => -75,
      getSouth: () => 40,
      getEast: () => -73,
      getNorth: () => 41,
    }),
    setLayoutProperty: vi.fn(),
    getLayer: () => ({}),
    resize: vi.fn(),
    triggerRepaint: vi.fn(),
    setBearing: (next: number) => {
      bearing = next;
    },
    setPitch: (next: number) => {
      pitch = next;
    },
    getContainer: () => ({ clientWidth: 800, clientHeight: 600 }),
    project: ([lng]: [number, number]) => ({ x: lng === -100 ? 400 : 900, y: 300 }),
  };
  return map;
}

describe('bindMapSessionView', () => {
  it('attaches the view, applies camera moves, and syncs on moveend', async () => {
    const session = createMapSession({
      document: {
        id: 'bind-map',
        camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 0, bearing: 0 },
        layers: { places: { id: 'places', visible: true } },
        sources: {},
      },
    });
    const map = createFakeMap();
    const unbind = bindMapSessionView({ session, map });

    expect(session.getState().ready).toBe(true);
    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-73.5, 40.8], zoom: 11, pitch: 0, bearing: 0 },
      immediate: true,
    });
    expect(map.getCenter()).toEqual({ lng: -73.5, lat: 40.8 });

    map.jumpTo({ center: [-72, 41], zoom: 9, pitch: 0, bearing: 0 });
    map.emit('moveend');
    await vi.waitFor(() => {
      expect(session.getState().camera.center).toEqual([-72, 41]);
    });
    expect(session.getState().viewport).toEqual({
      west: -75,
      south: 40,
      east: -73,
      north: 41,
    });

    unbind();
    expect(session.getState().ready).toBe(false);
    session.dispose();
  });

  it('maps camera bootstrap attributes', () => {
    expect(
      mapCameraToWsBootstrapAttrs({
        center: [-74.006, 40.7128],
        zoom: 12,
        pitch: 3,
        bearing: 9,
      }),
    ).toEqual({
      lat: '40.7128',
      lng: '-74.006',
      zoom: '12',
      pitch: '3',
      bearing: '9',
    });
  });

  it('repaints after a camera jump', () => {
    const setBearing = vi.fn();
    const setPitch = vi.fn();
    const map = {
      resize: vi.fn(),
      triggerRepaint: vi.fn(),
      getBearing: () => 12.5,
      setBearing,
      getPitch: () => 40,
      setPitch,
    };
    repaintMapAfterCameraJump(map);
    expect(map.resize).toHaveBeenCalledOnce();
    expect(setBearing).toHaveBeenCalledWith(12.55);
    expect(setBearing).toHaveBeenCalledWith(12.5);
    expect(setPitch).toHaveBeenCalledWith(40.05);
    expect(setPitch).toHaveBeenCalledWith(40);
  });

  it('projects screen anchors and marks off-screen points', () => {
    const map = createFakeMap();
    const anchors = projectMapScreenAnchors(map, [
      { id: 'on', lng: -100, lat: 40 },
      { id: 'off', lng: -90, lat: 40 },
    ]);
    expect(anchors.find((anchor) => anchor.id === 'on')).toEqual({
      id: 'on',
      x: 400,
      y: 300,
      visible: true,
    });
    expect(anchors.find((anchor) => anchor.id === 'off')?.visible).toBe(false);
  });

  it('binds shell resize when ResizeObserver exists', () => {
    const map = createFakeMap();
    const shell = document.createElement('div');
    Object.defineProperty(shell, 'clientWidth', { value: 640 });
    Object.defineProperty(shell, 'clientHeight', { value: 480 });
    const unbind = bindMapShellResize(shell, () => map, shell);
    unbind();
    expect(typeof unbind).toBe('function');
  });
});
