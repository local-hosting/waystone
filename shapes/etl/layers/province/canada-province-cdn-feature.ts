/**
 * Province/territory boundary GeoJSON for Globe CDN — Statistics Canada PR layer.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { capAdmin1OutlineVertices, simplifyAdmin1OutlineGeometry } from '../../core/publish/admin1-outline-geometry.js';

export type CanadaProvinceBoundaryFeature = Feature<
  Polygon | MultiPolygon,
  { pruid: string; stateCode: string; stateFips: string; name: string }
>;

/** Island / archipelago divisions that legitimately remain MultiPolygon. */
export const CANADA_MULTIPOLYGON_DIVISION_CODES = new Set(['bc', 'nl', 'ns', 'nb', 'pe', 'nu', 'nt']);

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

function keepMainlandPolygon(geometry: Polygon | MultiPolygon, stateCode: string): Polygon | MultiPolygon {
  if (CANADA_MULTIPOLYGON_DIVISION_CODES.has(stateCode) || geometry.type === 'Polygon') {
    return geometry;
  }

  if (geometry.type !== 'MultiPolygon') return geometry;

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


function simplifyDivisionGeometry(
  geometry: Polygon | MultiPolygon,
  stateCode: string
): Polygon | MultiPolygon {
  return simplifyAdmin1OutlineGeometry(geometry, {
    allowMultiPolygon: CANADA_MULTIPOLYGON_DIVISION_CODES.has(stateCode),
  });
}

export function toCanadaProvinceCdnFeature(
  feature: Feature<Polygon | MultiPolygon>
): CanadaProvinceBoundaryFeature | null {
  const props = feature.properties ?? {};
  const stateCode = String(props.stateCode ?? '').toLowerCase();
  const pruid = String(props.pruid ?? '').trim();
  if (!stateCode || !pruid) return null;

  const name = String(props.name ?? stateCode.toUpperCase()).trim();
  const geometry = feature.geometry;
  if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return null;

  const optimized = capAdmin1OutlineVertices(simplifyDivisionGeometry(geometry, stateCode));

  return {
    type: 'Feature',
    id: stateCode,
    properties: {
      pruid,
      stateCode,
      stateFips: pruid,
      name,
    },
    geometry: optimized,
  };
}

export function buildCanadaProvinceCdnCollection(
  features: Feature<Polygon | MultiPolygon>[]
): FeatureCollection<Polygon | MultiPolygon> {
  const optimized = features
    .map(toCanadaProvinceCdnFeature)
    .filter((feature): feature is CanadaProvinceBoundaryFeature => feature != null);

  return { type: 'FeatureCollection', features: optimized };
}
