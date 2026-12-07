import { describe, expect, it, vi } from 'vitest';
import { createWsMap } from '../../../../adapters/svelte/createWsMap';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('createWsMap', () => {
  it('tracks ready state via subscribe', () => {
    const wsMap = createWsMap();
    const states: boolean[] = [];
    const unsub = wsMap.subscribe(state => states.push(state.isReady));

    expect(wsMap.get().isReady).toBe(false);

    const el = document.createElement('ws-map') as WsMapElement;
    el.getMap = () => ({ id: 'map-1' });
    wsMap.setMapElement(el);

    el.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        detail: { element: el, map: { id: 'map-1' } },
      })
    );

    expect(states).toContain(true);
    expect(wsMap.get().mapInstance).toEqual({ id: 'map-1' });

    wsMap.destroy();
    unsub();
  });

  it('invokes onReady handler from options', async () => {
    const onReady = vi.fn();
    const api = createWsMap({ onReady });
    const el = document.createElement('ws-map') as WsMapElement;
    el.getMap = () => ({ id: 'map-2' });
    api.setMapElement(el);

    el.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        detail: { element: el, map: { id: 'map-2' } },
      })
    );

    expect(onReady).toHaveBeenCalledTimes(1);
    api.destroy();
  });
});
