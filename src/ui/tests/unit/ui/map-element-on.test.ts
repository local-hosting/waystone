// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { bindWsMapSemanticEvents } from '../../../utils/map-semantic-events';
import { offWsMapEvent, onWsMapEvent } from '../../../utils/map-element-on';

describe('map-element-on', () => {
  it('onWsMapEvent receives ws-map-moveend detail', () => {
    const wsMap = document.createElement('ws-map');
    const handler = vi.fn();
    const unbind = onWsMapEvent(wsMap, 'moveend', handler);

    wsMap.dispatchEvent(
      new CustomEvent('ws-map-moveend', {
        detail: { map: {}, element: wsMap, bounds: { north: 1 } },
      })
    );

    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ element: wsMap, bounds: { north: 1 } })
    );

    unbind();
    wsMap.dispatchEvent(
      new CustomEvent('ws-map-moveend', {
        detail: { map: {}, element: wsMap },
      })
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('offWsMapEvent removes listener', () => {
    const wsMap = document.createElement('ws-map');
    const handler = vi.fn();
    onWsMapEvent(wsMap, 'click', handler);
    offWsMapEvent(wsMap, 'click', handler);

    wsMap.dispatchEvent(
      new CustomEvent('ws-map-click', {
        detail: { map: {}, element: wsMap },
      })
    );
    expect(handler).not.toHaveBeenCalled();
  });

  it('ws-map.on integrates with bindWsMapSemanticEvents', () => {
    const wsMap = document.createElement('ws-map') as HTMLElement & {
      on: typeof onWsMapEvent extends (el: HTMLElement, e: infer E, h: infer H) => unknown
        ? <Ev extends 'moveend' | 'click'>(event: Ev, handler: (detail: unknown) => void) => () => void
        : never;
    };
    Object.assign(wsMap, {
      on: (event: 'moveend' | 'click', handler: (detail: unknown) => void) =>
        onWsMapEvent(wsMap, event, handler as never),
    });

    const handlers: Record<string, Array<(...args: unknown[]) => void>> = {};
    const map = {
      on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
        handlers[event] = handlers[event] ?? [];
        handlers[event].push(handler);
      }),
      off: vi.fn(),
      getBounds: () => ({}),
    };

    const moveend = vi.fn();
    wsMap.on('moveend', moveend);
    bindWsMapSemanticEvents(wsMap, map);
    handlers.moveend?.[0]?.();
    expect(moveend).toHaveBeenCalledTimes(1);
  });

  it('onWsMapEvent receives control click details', () => {
    const wsMap = document.createElement('ws-map');
    const handler = vi.fn();
    onWsMapEvent(wsMap, 'controlclick', handler);
    const button = document.createElement('button');

    wsMap.dispatchEvent(
      new CustomEvent('ws-map-control-click', {
        detail: { action: 'save', button, element: wsMap, map: {} },
      })
    );

    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'save', button, element: wsMap })
    );
  });
});
