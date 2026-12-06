import { describe, expect, it, vi } from 'vitest';
import { createWsMapContainer } from '../../../../adapters/svelte/createWsMapContainer';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('createWsMapContainer', () => {
  it('forwards ready events for maps in container', () => {
    const container = document.createElement('div');
    const map = document.createElement('ws-map') as WsMapElement;
    map.getMap = () => ({ id: 'in-container' });
    container.appendChild(map);
    document.body.appendChild(container);

    const onReady = vi.fn();
    const api = createWsMapContainer({ onReady });
    api.start(container);

    map.dispatchEvent(
      new CustomEvent('ws-map-ready', {
        bubbles: true,
        detail: { element: map, map: { id: 'in-container' } },
      })
    );

    expect(onReady).toHaveBeenCalledTimes(1);
    api.destroy();
    container.remove();
  });
});
