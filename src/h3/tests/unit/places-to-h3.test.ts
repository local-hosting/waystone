import { describe, expect, it } from 'vitest';
import { getResolution, latLngToCell } from 'h3-js';
import {
  boundsForH3FeatureCollection,
  PLACE_H3_CELL_RESOLUTION,
  placesToH3FeatureCollection,
} from '../../src/cell/places-to-h3';

describe('placesToH3FeatureCollection', () => {
  it('maps each place to one fixed H3 cell', () => {
    const boston = { name: 'Boston', lat: 42.36, lng: -71.06 };
    const collection = placesToH3FeatureCollection([boston]);
    const cell = collection.features[0]?.properties?.h3Index as string;
    expect(cell).toBe(latLngToCell(boston.lat, boston.lng, PLACE_H3_CELL_RESOLUTION));
    expect(getResolution(cell)).toBe(PLACE_H3_CELL_RESOLUTION);
    expect(placesToH3FeatureCollection([boston]).features[0]?.properties?.h3Index).toBe(cell);
  });

  it('paints a stored H3 cell without remapping from zoom or coordinates', () => {
    const cell = latLngToCell(40.7128, -74.006, 9);
    const collection = placesToH3FeatureCollection(
      [{ name: 'New York, NY', lat: 40.7128, lng: -74.006, h3: cell }],
      7,
    );
    expect(collection.features[0]?.properties?.h3Index).toBe(cell);
    expect(getResolution(cell)).toBe(9);
  });

  it('builds one polygon per place and a covering bbox', () => {
    const collection = placesToH3FeatureCollection(
      [
        { name: 'Boston', lat: 42.36, lng: -71.06 },
        { name: 'Paris', lat: 48.86, lng: 2.35 },
      ],
      4,
    );
    expect(collection.features).toHaveLength(2);
    expect(collection.features[0]?.geometry.type).toBe('Polygon');
    const bounds = boundsForH3FeatureCollection(collection);
    expect(bounds).not.toBeNull();
    expect(bounds![0]).toBeLessThan(-70);
    expect(bounds![2]).toBeGreaterThan(2);
  });
});
