// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindWsPointLayerEvents } from '../../../utils/map-events';

function mapClick(wsMap: HTMLElement, originalEvent: Event): void {
  wsMap.dispatchEvent(
    new CustomEvent('ws-map-click', {
      detail: { element: wsMap, map: {}, lngLat: { lng: 1, lat: 2 }, originalEvent },
    })
  );
}

function pointClick(wsMap: HTMLElement, originalEvent: Event): void {
  wsMap.dispatchEvent(
    new CustomEvent('ws-point-click', {
      detail: { element: wsMap, map: {}, features: [{ id: 'a' }], originalEvent },
    })
  );
}

describe('bindWsPointLayerEvents onBackgroundClick', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fires when the map is clicked off every marker', () => {
    const wsMap = document.createElement('ws-map');
    const onBackgroundClick = vi.fn();
    const unbind = bindWsPointLayerEvents(wsMap, { onBackgroundClick }, { targetWsMap: wsMap });

    mapClick(wsMap, new MouseEvent('click'));
    vi.runAllTimers();

    expect(onBackgroundClick).toHaveBeenCalledTimes(1);
    expect(onBackgroundClick.mock.calls[0][0].lngLat).toEqual({ lng: 1, lat: 2 });
    unbind();
  });

  it('does not fire when the same click hit a marker (either dispatch order)', () => {
    const wsMap = document.createElement('ws-map');
    const onBackgroundClick = vi.fn();
    const unbind = bindWsPointLayerEvents(wsMap, { onBackgroundClick }, { targetWsMap: wsMap });

    const first = new MouseEvent('click');
    mapClick(wsMap, first);
    pointClick(wsMap, first);
    const second = new MouseEvent('click');
    pointClick(wsMap, second);
    mapClick(wsMap, second);
    vi.runAllTimers();

    expect(onBackgroundClick).not.toHaveBeenCalled();
    unbind();
  });

  it('stops listening after teardown', () => {
    const wsMap = document.createElement('ws-map');
    const onBackgroundClick = vi.fn();
    const unbind = bindWsPointLayerEvents(wsMap, { onBackgroundClick }, { targetWsMap: wsMap });

    mapClick(wsMap, new MouseEvent('click'));
    unbind();
    vi.runAllTimers();

    expect(onBackgroundClick).not.toHaveBeenCalled();
  });
});
