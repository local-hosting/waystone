import type { FeatureCollection, Polygon } from 'geojson';
import { coordinatesToH3 } from '../geometry/core';
import { h3ToPolygon } from '../geometry/boundary';

export type CountHexCollection = FeatureCollection<Polygon, { h3: string; count: number }>;

/** Bin `[lng, lat]` points into H3 cells and return count-filled hex polygons. */
export function countPointsByH3(
  points: ReadonlyArray<readonly [number, number]>,
  resolution: number,
): CountHexCollection {
  const toH3 = coordinatesToH3(resolution);
  const counts = new Map<string, number>();
  for (const [lng, lat] of points) {
    const cell = toH3([lat, lng]);
    counts.set(cell, (counts.get(cell) ?? 0) + 1);
  }
  return {
    type: 'FeatureCollection',
    features: [...counts.entries()].flatMap(([h3, count]) => {
      const geometry = h3ToPolygon(h3);
      if (!geometry) return [];
      return [{
        type: 'Feature' as const,
        properties: { h3, count },
        geometry,
      }];
    }),
  };
}
