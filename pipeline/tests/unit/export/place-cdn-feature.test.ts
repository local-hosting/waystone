import { describe, expect, it } from 'vitest';
import {
  exteriorOnlyGeometry,
  optimizePlaceGeometry,
  placeGeometryBbox,
  toCdnPlaceFeature,
} from '../../../host/export/place-cdn-feature.js';

describe('place-cdn-feature', () => {
  it('strips interior rings for CDN outline geometry', () => {
    const geometry = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [-97.8, 30.2],
          [-97.7, 30.2],
          [-97.7, 30.3],
          [-97.8, 30.3],
          [-97.8, 30.2],
        ],
        [
          [-97.75, 30.24],
          [-97.74, 30.24],
          [-97.74, 30.25],
          [-97.75, 30.25],
          [-97.75, 30.24],
        ],
      ],
    };

    const exterior = exteriorOnlyGeometry(geometry);
    expect(exterior.coordinates).toHaveLength(1);

    const optimized = optimizePlaceGeometry(geometry);
    expect(optimized.type).toBe('Polygon');
    if (optimized.type === 'Polygon') {
      expect(optimized.coordinates).toHaveLength(1);
    }

    const feature = toCdnPlaceFeature({
      type: 'Feature',
      geometry,
      properties: {
        slug: 'austin',
        name: 'Austin',
        geoid: '4805000',
        placefp: '05000',
        state: 'tx',
      },
    });
    expect(feature.geometry.type).toBe('Polygon');
    if (feature.geometry.type === 'Polygon') {
      expect(feature.geometry.coordinates).toHaveLength(1);
    }

    const bbox = placeGeometryBbox(geometry);
    expect(bbox).toEqual([-97.8, 30.2, -97.7, 30.3]);
  });
});
