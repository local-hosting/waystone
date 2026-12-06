/**
 * State boundary GeoJSON for Globe CDN — Census TIGER STATE layer.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { regionForStateFips } from '../../src/crosswalk/region-from-state.js';
import type { UsMapRegionId } from '../../src/types/us-map-regions.js';
import { capStateOutlineVertices, MULTIPOLYGON_STATE_CODES } from './build-state-boundaries.js';
import { optimizeCdnOutlineGeometry } from '../../core/publish/cdn-outline-geometry.js';

export type StateBoundaryFeature = Feature<
  Polygon | MultiPolygon,
  { stateFips: string; stateCode: string; region: UsMapRegionId; name?: string }
>;

function ringAreaM2(ring: number[][]): number {
  if (ring.length < 4) return 0;
  let area = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const [x1, y1] = ring[i]!;
    const [x2, y2] = ring[i + 1]!;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area / 2);
}

/** Continental states — mainland only; TIGER includes island fragments as MultiPolygon. */
function keepMainlandPolygon(geometry: Polygon | MultiPolygon, stateCode: string): Polygon | MultiPolygon {
  if (MULTIPOLYGON_STATE_CODES.has(stateCode) || geometry.type === 'Polygon') {
    return geometry;
  }

  let largest = geometry.coordinates[0];
  let largestArea = ringAreaM2(largest?.[0] ?? []);

  for (const polygon of geometry.coordinates.slice(1)) {
    const area = ringAreaM2(polygon[0] ?? []);
    if (area > largestArea) {
      largest = polygon;
      largestArea = area;
    }
  }

  if (!largest?.[0]) return geometry;
  return { type: 'Polygon', coordinates: largest };
}

export function toCdnStateFeature(feature: Feature<Polygon | MultiPolygon>): StateBoundaryFeature {
  const stateFips = String(feature.properties?.stateFips ?? '').padStart(2, '0');
  const stateCode = String(feature.properties?.stateCode ?? '').toLowerCase();
  const name = feature.properties?.name;
  const geometry = capStateOutlineVertices(
    keepMainlandPolygon(optimizeCdnOutlineGeometry(feature.geometry), stateCode)
  );

  return {
    type: 'Feature',
    id: stateCode || stateFips,
    properties: {
      stateFips,
      stateCode,
      region: regionForStateFips(stateFips),
      ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
    },
    geometry,
  };
}

export function buildCdnStatesCollection(
  features: Feature<Polygon | MultiPolygon>[]
): FeatureCollection<Polygon | MultiPolygon> {
  return { type: 'FeatureCollection', features: features.map(toCdnStateFeature) };
}
