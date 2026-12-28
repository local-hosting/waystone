import { describe, it, expect } from 'vitest';
import { interpolateAlongPath } from '../../../utils/interpolation/along-path';
import { pointAlongLine, pointsAlongLine, sliceAlongLine } from '../../../utils/interpolation/resample';

describe('interpolateAlongPath', () => {
  const path: [number, number][] = [
    [40.7128, -74.006],
    [40.72, -74.0],
    [40.73, -73.99],
  ];

  it('returns start at fraction 0', () => {
    const point = interpolateAlongPath(0)(path);
    expect(point?.[0]).toBeCloseTo(40.7128, 4);
    expect(point?.[1]).toBeCloseTo(-74.006, 4);
  });

  it('returns end at fraction 1', () => {
    const point = interpolateAlongPath(1)(path);
    expect(point?.[0]).toBeCloseTo(40.73, 4);
    expect(point?.[1]).toBeCloseTo(-73.99, 4);
  });

  it('returns midpoint along path', () => {
    const point = interpolateAlongPath(0.5)(path);
    expect(point).not.toBeNull();
    expect(point![0]).toBeGreaterThan(40.7128);
    expect(point![0]).toBeLessThan(40.73);
  });

  it('accepts GeoJSON lon/lat coordinates', () => {
    const geoJsonPath: [number, number][] = [
      [-74.006, 40.7128],
      [-74.0, 40.72],
      [-73.99, 40.73],
    ];
    const point = interpolateAlongPath(1)(geoJsonPath);
    expect(point?.[0]).toBeCloseTo(40.73, 4);
    expect(point?.[1]).toBeCloseTo(-73.99, 4);
  });

  it('keeps GeoJSON LineString order for Antwerp', () => {
    const line = {
      type: 'LineString' as const,
      coordinates: [
        [4.4025, 51.2194],
        [4.42, 51.23],
      ],
    };
    const point = interpolateAlongPath(0)(line);
    expect(point?.[0]).toBeCloseTo(51.2194, 4);
    expect(point?.[1]).toBeCloseTo(4.4025, 4);
  });

  it('returns null for empty path', () => {
    expect(interpolateAlongPath(0.5)([])).toBeNull();
  });
});

describe('pointsAlongLine', () => {
  it('follows a bend instead of the straight chord', () => {
    const road: [number, number][] = [
      [-122.4, 37.8],
      [-122.4, 37.9],
      [-122.2, 37.9],
    ];
    const points = pointsAlongLine(road, 1000);
    const mid = points[Math.floor(points.length / 2)];
    expect(points[0]).toEqual([-122.4, 37.8]);
    expect(points[points.length - 1]).toEqual([-122.2, 37.9]);
    expect(mid?.[1]).toBeGreaterThan(37.88);
    expect(mid?.[0]).toBeLessThan(-122.25);
  });

  it('returns no points for an empty line', () => {
    expect(pointsAlongLine([], 1000)).toEqual([]);
  });
});

describe('pointAlongLine', () => {
  const road: [number, number][] = [
    [-122.4, 37.8],
    [-122.4, 37.9],
    [-122.2, 37.9],
  ];

  it('stays on the bend at the halfway distance', () => {
    const point = pointAlongLine(road, 0.5);
    expect(point?.[1]).toBeGreaterThan(37.88);
    expect(point?.[0]).toBeLessThan(-122.25);
  });

  it('returns the ends at 0 and 1', () => {
    expect(pointAlongLine(road, 0)).toEqual([-122.4, 37.8]);
    expect(pointAlongLine(road, 1)).toEqual([-122.2, 37.9]);
    expect(pointAlongLine([], 0.5)).toBeNull();
  });
});

describe('sliceAlongLine', () => {
  const road: [number, number][] = [
    [-122.4, 37.8],
    [-122.4, 37.9],
    [-122.2, 37.9],
  ];

  it('keeps the start at 0 and the whole line at 1', () => {
    expect(sliceAlongLine(road, 0)).toEqual([[-122.4, 37.8]]);
    expect(sliceAlongLine(road, 1)).toEqual(road);
    expect(sliceAlongLine([], 0.5)).toEqual([]);
  });

  it('stops at the halfway distance', () => {
    const slice = sliceAlongLine(road, 0.5);
    const end = slice[slice.length - 1];
    expect(slice[0]).toEqual([-122.4, 37.8]);
    expect(end?.[1]).toBeGreaterThan(37.88);
    expect(end?.[0]).toBeLessThan(-122.25);
  });
});
