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

  it('dispatches a semantic event for control button clicks', () => {
    const wsMap = document.createElement('ws-map');
    const container = document.createElement('div');
    const controls = document.createElement('div');
    controls.className = 'maplibregl-control-container';
    const button = document.createElement('button');
    button.setAttribute('data-action-id', 'save');
    button.setAttribute('aria-label', 'Save map view');
    const icon = document.createElement('span');
    icon.className = 'maplibregl-ctrl-icon mapboxgl-ctrl-icon';
    button.appendChild(icon);
    controls.appendChild(button);
    container.appendChild(controls);
    wsMap.appendChild(container);

    const map = {
      on: vi.fn(),
      off: vi.fn(),
      getContainer: () => container,
    };
    const controlClick = vi.fn();
    wsMap.addEventListener('ws-map-control-click', controlClick);
    const cleanup = bindWsMapSemanticEvents(wsMap, map);

    icon.click();

    expect(controlClick).toHaveBeenCalledTimes(1);
    expect(controlClick.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        detail: expect.objectContaining({
          action: 'save',
          button,
          element: wsMap,
        }),
      })
    );

    cleanup();
  });
});
