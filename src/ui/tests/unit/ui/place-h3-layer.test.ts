import { describe, expect, it, vi } from 'vitest';
import { latLngToCell } from 'h3-js';
import { paintPlaceH3Cells, placeH3Bounds } from '../../../utils/place-h3-layer';

describe('placeH3Bounds', () => {
  it('covers the cells for the given places', () => {
    const bounds = placeH3Bounds([{ name: 'Boston', lat: 42.36, lng: -71.06 }]);
    expect(bounds).not.toBeNull();
    expect(bounds![0]).toBeLessThan(-71.06);
    expect(bounds![2]).toBeGreaterThan(-71.06);
  });
});

describe('paintPlaceH3Cells', () => {
  it('writes the same cell geojson regardless of map zoom', () => {
    const setData = vi.fn();
    const map = {
      getZoom: () => 4,
      getSource: vi.fn(() => ({ setData })),
      addSource: vi.fn(),
      getLayer: vi.fn(() => ({})),
      addLayer: vi.fn(),
      isStyleLoaded: () => true,
    };
    const element = {
      getMap: () => map,
    } as unknown as HTMLElement & { getMap: () => typeof map };

    paintPlaceH3Cells(element, [{ name: 'Boston', lat: 42.36, lng: -71.06 }]);
    expect(setData).toHaveBeenCalled();
    const first = setData.mock.calls[0][0] as { features: { properties: { h3Index: string } }[] };
    expect(first.features).toHaveLength(1);
    expect(first.features[0]?.properties.h3Index).toBe(latLngToCell(42.36, -71.06, 7));

    map.getZoom = () => 12;
    paintPlaceH3Cells(element, [{ name: 'Boston', lat: 42.36, lng: -71.06 }]);
    const second = setData.mock.calls[1][0] as { features: { properties: { h3Index: string } }[] };
    expect(second.features[0]?.properties.h3Index).toBe(first.features[0]?.properties.h3Index);
  });
});
