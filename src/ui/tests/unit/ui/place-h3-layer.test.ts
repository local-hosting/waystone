import { describe, expect, it, vi } from 'vitest';
import { paintPlaceH3Cells, placeH3Bounds } from '../../../utils/place-h3-layer';

describe('placeH3Bounds', () => {
  it('covers the cells for the given places', () => {
    const bounds = placeH3Bounds([{ name: 'Boston', lat: 42.36, lng: -71.06 }], 4);
    expect(bounds).not.toBeNull();
    expect(bounds![0]).toBeLessThan(-71);
    expect(bounds![2]).toBeGreaterThan(-71);
  });
});

describe('paintPlaceH3Cells', () => {
  it('writes cell geojson onto the map source', () => {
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
    const collection = setData.mock.calls[0][0] as { features: unknown[] };
    expect(collection.features.length).toBe(1);
  });
});
