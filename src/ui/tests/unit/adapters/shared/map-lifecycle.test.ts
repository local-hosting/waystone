import { describe, expect, it, vi } from 'vitest';
import { bindWsMapLifecycle } from '../../../../adapters/shared/map-lifecycle';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('bindWsMapLifecycle', () => {
  it('forwards ws-map-ready and cleans up', () => {
    const wsMap = document.createElement('ws-map') as WsMapElement;
    wsMap.getMap = () => ({ id: 'map-1' });
    const onReady = vi.fn();
    const onUnload = vi.fn();

    const unbind = bindWsMapLifecycle(wsMap, { onReady, onUnload });

    wsMap.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        detail: { element: wsMap, map: { id: 'map-1' } },
      })
    );
    expect(onReady).toHaveBeenCalledTimes(1);

    wsMap.dispatchEvent(
      new CustomEvent('ws-map-unload', {
        detail: { element: wsMap, map: { id: 'map-1' } },
      })
    );
    expect(onUnload).toHaveBeenCalledTimes(1);

    unbind();
    wsMap.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        detail: { element: wsMap, map: { id: 'map-1' } },
      })
    );
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
