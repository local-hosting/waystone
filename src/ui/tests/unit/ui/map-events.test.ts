// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { bindWsPointLayerEvents } from '../../../utils/map-events';

describe('map-events', () => {
  it('bindWsPointLayerEvents forwards matching map events', () => {
    const wsMap = document.createElement('ws-map');
    const map = {};
    const onClick = vi.fn();
    const unbind = bindWsPointLayerEvents(wsMap, { onClick }, { mapInstance: map });

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: { map, features: [{ properties: { slug: 'a' } }] },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: { map: {}, features: [{ properties: { slug: 'b' } }] },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    unbind();
  });

  it('bindWsPointLayerEvents matches by element when wsMap option is set', () => {
    const wsMap = document.createElement('ws-map');
    const otherMap = document.createElement('ws-map');
    const onClick = vi.fn();
    const unbind = bindWsPointLayerEvents(wsMap, { onClick }, { targetWsMap: wsMap });

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: {
          element: wsMap,
          map: {},
          features: [{ properties: { slug: 'a' } }],
        },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: {
          element: otherMap,
          map: {},
          features: [{ properties: { slug: 'b' } }],
        },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    unbind();
  });
});
