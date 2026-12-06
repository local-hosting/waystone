// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { bindWsMapSemanticEvents } from '../../../utils/map-semantic-events';

describe('bindWsMapSemanticEvents', () => {
  it('dispatches ws-map-moveend and ws-map-click', () => {
    const wsMap = document.createElement('ws-map');
    const handlers: Record<string, Array<(...args: unknown[]) => void>> = {};
    const map = {
      on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
        handlers[event] = handlers[event] ?? [];
        handlers[event].push(handler);
      }),
      off: vi.fn(),
      getBounds: () => ({ north: 1 }),
    };

    const moveend = vi.fn();
    const click = vi.fn();
    wsMap.addEventListener('ws-map-moveend', moveend);
    wsMap.addEventListener('ws-map-click', click);

    bindWsMapSemanticEvents(wsMap, map);

    handlers.moveend?.[0]?.();
    expect(moveend).toHaveBeenCalledTimes(1);

    handlers.click?.[0]?.({ lngLat: { lng: 1, lat: 2 } });
    expect(click).toHaveBeenCalledTimes(1);
  });
});
