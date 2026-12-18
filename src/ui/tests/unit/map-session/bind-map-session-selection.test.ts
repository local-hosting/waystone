import { describe, expect, it, vi } from 'vitest';
import { createMapSession } from '@local-hosting/waystone/core/map-session';
import { bindMapSessionSelection } from '../../../map-session/selection/bind-map-session-selection';
import {
  coordsFromPointEvent,
  idFromPointEvent,
} from '../../../map-session/selection/coords-from-point-event';

describe('bindMapSessionSelection', () => {
  it('reads coordinates from point events', () => {
    expect(coordsFromPointEvent({ lngLat: { lat: 40.7, lng: -74 } })).toEqual({
      lng: -74,
      lat: 40.7,
    });
    expect(
      coordsFromPointEvent({
        features: [{ geometry: { coordinates: [-73, 41] } }],
      }),
    ).toEqual({ lng: -73, lat: 41 });
    expect(idFromPointEvent({ features: [{ id: 12 }] })).toBe('12');
    expect(idFromPointEvent({ features: [{ properties: { slug: 'harbor' } }] })).toBe('harbor');
  });

  it('selects, hovers, and clears from ws-map point events', async () => {
    const session = createMapSession({
      document: {
        id: 'selection-bind',
        camera: { center: [-74, 40.7], zoom: 12, pitch: 0, bearing: 0 },
        layers: {},
        sources: {},
      },
    });
    const element = document.createElement('div');
    const unbind = bindMapSessionSelection(session, element);

    element.dispatchEvent(
      new CustomEvent('ws-point-hover', {
        detail: { features: [{ id: 'place-1' }], lngLat: { lng: -74, lat: 40.7 } },
      }),
    );
    await vi.waitFor(() => {
      expect(session.getState().hoverId).toBe('place-1');
    });

    element.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: {
          features: [{ id: 'place-1', properties: { kind: 'place' } }],
          lngLat: { lng: -74, lat: 40.7 },
        },
      }),
    );
    await vi.waitFor(() => {
      expect(session.getState().selection?.id).toBe('place-1');
    });
    expect(session.getState().selection?.coordinates).toEqual([-74, 40.7]);

    element.dispatchEvent(new CustomEvent('ws-map-click', { detail: {} }));
    await vi.waitFor(() => {
      expect(session.getState().selection).toBeNull();
    });

    unbind();
    session.dispose();
  });
});
