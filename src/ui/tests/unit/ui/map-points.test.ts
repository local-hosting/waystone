import { describe, expect, it, vi } from 'vitest';
import {
  fitMapToLngLats,
  lngLatsFromMapPoints,
  selectMapPoint,
  setMapPoints,
} from '../../../utils/map-points';

describe('map points', () => {
  it('writes named lat/lng attributes without swapping Antwerp', () => {
    const element = document.createElement('div');
    setMapPoints(element, [{ name: 'Peter Eysermans', lat: 51.2194, lng: 4.4025, opacity: 0.28 }]);
    const point = element.querySelector('ws-point');
    expect(point?.getAttribute('lat')).toBe('51.2194');
    expect(point?.getAttribute('lng')).toBe('4.4025');
    expect(lngLatsFromMapPoints(element)).toEqual([{ lat: 51.2194, lng: 4.4025 }]);
  });

  it('selects a point by name', () => {
    const element = document.createElement('div');
    setMapPoints(element, [
      { name: 'Peter Eysermans', lat: 51.2194, lng: 4.4025 },
      { name: 'Philip Anderson', lat: 42.3601, lng: -71.0589 },
    ]);
    selectMapPoint(element, { name: 'Peter Eysermans', lat: 51.2194, lng: 4.4025 });
    const selected = [...element.querySelectorAll('ws-point')].filter((point) => point.getAttribute('selected') === 'true');
    expect(selected).toHaveLength(1);
    expect(selected[0]?.getAttribute('point-name')).toBe('Peter Eysermans');
  });

  it('fits the camera to child points', () => {
    const easeTo = vi.fn();
    const element = {
      clientWidth: 640,
      clientHeight: 360,
      getMap: () => ({
        getCanvas: () => ({ clientWidth: 640, clientHeight: 360 }),
        getMinZoom: () => 0,
        getMaxZoom: () => 22,
        setMinZoom: vi.fn(),
        setRenderWorldCopies: vi.fn(),
        setProjection: vi.fn(),
        easeTo,
      }),
    } as unknown as HTMLElement & { getMap: () => unknown };

    fitMapToLngLats(element, [
      { lat: 51.2194, lng: 4.4025 },
      { lat: 42.3601, lng: -71.0589 },
    ]);
    expect(easeTo).toHaveBeenCalled();
  });
});
