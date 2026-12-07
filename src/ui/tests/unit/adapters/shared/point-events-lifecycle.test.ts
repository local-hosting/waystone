// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { bindWsMapPointEventsLifecycle } from '../../../../adapters/shared/point-events-lifecycle';

describe('bindWsMapPointEventsLifecycle', () => {
  it('wires on ws-map-ready and re-wires on ws-map-unfreeze', () => {
    const container = document.createElement('div');
    const wsMap = document.createElement('ws-map');
    container.appendChild(wsMap);
    const onClick = vi.fn();
    const unbind = bindWsMapPointEventsLifecycle(container, { onClick });

    const map = {};
    document.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        detail: { map, element: wsMap },
        bubbles: true,
      })
    );

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: { map, element: wsMap, features: [{ properties: { slug: 'a' } }] },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    document.dispatchEvent(
      new CustomEvent('ws-map-unfreeze', {
        detail: { map, element: wsMap },
        bubbles: true,
      })
    );

    wsMap.dispatchEvent(
      new CustomEvent('ws-point-click', {
        detail: { map, element: wsMap, features: [{ properties: { slug: 'b' } }] },
      })
    );
    expect(onClick).toHaveBeenCalledTimes(2);

    unbind();
  });
});
