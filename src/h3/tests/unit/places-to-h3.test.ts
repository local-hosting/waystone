import { describe, expect, it } from 'vitest';
import {
  boundsForH3FeatureCollection,
  placeH3Resolution,
  placesToH3FeatureCollection,
} from '../../src/cell/places-to-h3';

describe('placesToH3FeatureCollection', () => {
  it('uses a coarser resolution at world zoom', () => {
    expect(placeH3Resolution(1)).toBe(3);
    expect(placeH3Resolution(12)).toBe(7);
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
