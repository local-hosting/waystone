import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  scheduleMapReadyWatchdog,
  tryForceWsMapReady,
} from '../../../../adapters/shared/map-ready-watchdog';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('map-ready-watchdog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tryForceWsMapReady calls onReady when map is renderable', () => {
    const el = document.createElement('ws-map') as WsMapElement;
    const canvas = document.createElement('canvas');
    el.appendChild(canvas);
    document.body.appendChild(el);
    el.getMap = () => ({ isStyleLoaded: () => true });

    const onReady = vi.fn();
    const forced = tryForceWsMapReady(el, onReady);

    expect(forced).toBe(true);
    expect(onReady).toHaveBeenCalledWith({
      element: el,
      map: { isStyleLoaded: expect.any(Function) },
    });
    el.remove();
  });

  it('scheduleMapReadyWatchdog resolves when canvas is ready', () => {
    const el = document.createElement('ws-map') as WsMapElement;
    document.body.appendChild(el);
    el.getMap = () => ({ isStyleLoaded: () => false });

    const onReady = vi.fn();
    const stop = scheduleMapReadyWatchdog(el, {
      canvasReadyMs: 0,
      pollMs: 100,
      onReady,
    });

    const canvas = document.createElement('canvas');
    el.appendChild(canvas);
    vi.advanceTimersByTime(100);

    expect(onReady).toHaveBeenCalledTimes(1);
    stop();
    el.remove();
  });
});
