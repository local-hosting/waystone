import { describe, expect, it, vi } from 'vitest';
import { bindWsMapContainerLifecycle } from '../../../../adapters/shared/container-lifecycle';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('bindWsMapContainerLifecycle', () => {
  it('forwards ready/unload/unfreeze only for maps inside the container', async () => {
    const container = document.createElement('div');
    const innerMap = document.createElement('ws-map') as WsMapElement;
    innerMap.getMap = () => ({ id: 'inner' });
    const outerMap = document.createElement('ws-map') as WsMapElement;
    outerMap.getMap = () => ({ id: 'outer' });

    container.appendChild(innerMap);
    document.body.appendChild(container);
    document.body.appendChild(outerMap);

    const onReady = vi.fn();
    const onUnload = vi.fn();
    const onUnfreeze = vi.fn();
    const unbind = bindWsMapContainerLifecycle(container, {
      onReady,
      onUnload,
      onUnfreeze,
    });

    innerMap.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        bubbles: true,
        detail: { element: innerMap, map: { id: 'inner' } },
      })
    );
    outerMap.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        bubbles: true,
        detail: { element: outerMap, map: { id: 'outer' } },
      })
    );

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady.mock.calls[0][0].map).toEqual({ id: 'inner' });

    innerMap.dispatchEvent(
      new CustomEvent('ws-map-unfreeze', {
        bubbles: true,
        detail: { element: innerMap, map: { id: 'inner' } },
      })
    );
    expect(onUnfreeze).toHaveBeenCalledTimes(1);

    innerMap.dispatchEvent(
      new CustomEvent('ws-map-unload', {
        bubbles: true,
        detail: { element: innerMap, map: { id: 'inner' } },
      })
    );
    expect(onUnload).toHaveBeenCalledTimes(1);

    unbind();
    container.remove();
    outerMap.remove();
  });

  it('no-ops for null container', () => {
    const unbind = bindWsMapContainerLifecycle(null, { onReady: vi.fn() });
    expect(unbind).toBeTypeOf('function');
    unbind();
  });
});
