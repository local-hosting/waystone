import { describe, expect, it } from 'vitest';
import { createMapSession } from '@local-hosting/waystone/core/map-session';
import {
  bindMapSessionCamera,
  createMapSessionCameraView,
} from '../../../map-session/camera/bind-map-session-camera';

describe('bindMapSessionCamera', () => {
  it('applies session camera commands onto the map', async () => {
    const session = createMapSession({
      document: {
        id: 'camera-bind',
        camera: { center: [-74, 40.7], zoom: 12, pitch: 0, bearing: 0 },
        layers: {},
        sources: {},
      },
    });
    let center = { lng: -74, lat: 40.7 };
    let zoom = 12;
    const map = {
      getCenter: () => center,
      getZoom: () => zoom,
      getPitch: () => 0,
      getBearing: () => 0,
      jumpTo: (options: Record<string, unknown>) => {
        const next = options.center as [number, number];
        center = { lng: next[0], lat: next[1] };
        zoom = options.zoom as number;
      },
      on: () => undefined,
      off: () => undefined,
    };
    session.attachView(createMapSessionCameraView(map));
    await session.dispatch({
      type: 'camera.focus',
      coordinates: [-70, 41],
      options: { zoom: 8, immediate: true },
    });
    expect(center).toEqual({ lng: -70, lat: 41 });
    expect(zoom).toBe(8);
    const unbind = bindMapSessionCamera(session, map);
    unbind();
    session.dispose();
  });
});
