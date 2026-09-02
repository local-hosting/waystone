import { describe, expect, it } from 'vitest';
import {
  exteriorOnlyGeometry,
  optimizePlaceGeometry,
  placeGeometryBbox,
  toCdnPlaceFeature,
} from '../../../layers/city/place-cdn-feature.js';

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
          [-97.75, 30.25],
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

  it('keeps Canadian province codes on place shards', () => {
    const feature = toCdnPlaceFeature({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[[-64.9, 47.7], [-64.8, 47.7], [-64.8, 47.8], [-64.9, 47.8], [-64.9, 47.7]]],
      },
      properties: {
        slug: 'bas-caraquet',
        name: 'Bas-Caraquet',
        geoid: '1315027',
        placefp: '15027',
        province: 'nb',
      },
    });
    expect(feature.properties.province).toBe('nb');
    expect(feature.properties.state).toBeUndefined();
  });

  it('keeps Canadian territory codes on place shards', () => {
    const feature = toCdnPlaceFeature({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[[-135.1, 60.7], [-135.0, 60.7], [-135.0, 60.8], [-135.1, 60.8], [-135.1, 60.7]]],
      },
      properties: {
        slug: 'whitehorse',
        name: 'Whitehorse',
        geoid: '6001006',
        placefp: '01006',
        territory: 'yt',
      },
    });
    expect(feature.properties.territory).toBe('yt');
    expect(feature.properties.state).toBeUndefined();
  });
});
