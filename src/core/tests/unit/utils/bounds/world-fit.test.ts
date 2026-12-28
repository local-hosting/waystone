import { describe, expect, it } from 'vitest';
import {
  boundsFromGeoJson,
  boundsFromLngLats,
  padBounds,
  unwrapLngSpan,
  worldFitCamera,
} from '../../../../utils/bounds/world-fit';

describe('unwrapLngSpan', () => {
  it('covers points that cross the antimeridian with the short arc', () => {
    const span = unwrapLngSpan([170, -170]);
    expect(span).not.toBeNull();
    expect(span!.east - span!.west).toBeCloseTo(20, 5);
  });

  it('covers a compact western cluster without wrapping the long way', () => {
    const span = unwrapLngSpan([-74, -73.9, -73.8]);
    expect(span?.west).toBeCloseTo(-74, 10);
    expect(span?.east).toBeCloseTo(-73.8, 10);
  });
});

describe('boundsFromLngLats', () => {
  it('returns null for an empty list', () => {
    expect(boundsFromLngLats([])).toBeNull();
  });

  it('frames US and Australia on the Pacific arc', () => {
    const bounds = boundsFromLngLats([
      { lat: 40.7, lng: -74 },
      { lat: -33.8, lng: 151.2 },
    ]);
    expect(bounds).not.toBeNull();
    expect(bounds![2] - bounds![0]).toBeLessThan(180);
  });
});

describe('boundsFromGeoJson', () => {
  it('walks polygon rings', () => {
    const bounds = boundsFromGeoJson({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]],
      },
    });
    expect(bounds).toEqual([-1, -1, 1, 1]);
  });
});

describe('padBounds', () => {
  it('expands each edge by at least the minimum pad', () => {
    const padded = padBounds([0, 0, 0.001, 0.001], 0.18, 0.012);
    expect(padded[0]).toBeCloseTo(-0.012, 10);
    expect(padded[1]).toBeCloseTo(-0.012, 10);
    expect(padded[2]).toBeCloseTo(0.013, 10);
    expect(padded[3]).toBeCloseTo(0.013, 10);
  });
});

describe('worldFitCamera', () => {
  it('uses min zoom when the span covers most of the world', () => {
    const camera = worldFitCamera([-170, -40, 170, 50], {
      width: 400,
      height: 300,
      minZoom: 1,
      maxZoom: 18,
    });
    expect(camera?.zoom).toBe(1);
  });

  it('zooms in for a city-scale box', () => {
    const camera = worldFitCamera([-74.02, 40.7, -73.97, 40.74], {
      width: 400,
      height: 300,
      minZoom: 1,
      maxZoom: 18,
    });
    expect(camera).not.toBeNull();
    expect(camera!.zoom).toBeGreaterThan(10);
    expect(camera!.lng).toBeCloseTo(-73.995, 2);
  });
});
