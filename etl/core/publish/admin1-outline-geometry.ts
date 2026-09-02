/**
 * Shared admin-1 outline geometry helpers for CDN export.
 */

import type { Feature, MultiPolygon, Polygon } from 'geojson';
import simplifyTurf from '@turf/simplify';
import { capStateOutlineVertices } from '../../layers/state/build-state-boundaries.js';
import { maxRingVertexCount } from './globe-shape-vertex-budget.js';
import { optimizeCdnOutlineGeometry } from './cdn-outline-geometry.js';

const CDN_MAX_MULTIPOLYGON_PARTS = 16;
const CDN_DENSE_RING_VERTEX_THRESHOLD = 4000;
const CDN_DENSE_RING_PRESIMPLIFY_TOLERANCE = 0.002;

function presimplifyToleranceFor(vertexCount: number): number {
  if (vertexCount > 80_000) return 0.04;
  if (vertexCount > 40_000) return 0.025;
  if (vertexCount > CDN_DENSE_RING_VERTEX_THRESHOLD) return 0.01;
  return CDN_DENSE_RING_PRESIMPLIFY_TOLERANCE;
}

function presimplifyDenseGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const simplifyGeometry = (input: Polygon | MultiPolygon, tolerance: number): Polygon | MultiPolygon => {
    const simplifyPart = (part: Polygon): Polygon | null => {
      const outer = part.coordinates[0];
      if (!outer || outer.length < 4) return null;
      try {
        const feature: Feature<Polygon> = { type: 'Feature', properties: {}, geometry: part };
        const simplified = simplifyTurf(feature, { tolerance, highQuality: false });
        const ring = simplified.geometry.coordinates[0];
        if (!ring || ring.length < 4) return null;
        return simplified.geometry;
      } catch {
        return null;
      }
    };

    if (input.type === 'Polygon') {
      const simplified = simplifyPart(input);
      return simplified ?? input;
    }
    const parts = input.coordinates
      .map((coords) => simplifyPart({ type: 'Polygon', coordinates: coords }))
      .filter((part): part is Polygon => part != null);
    if (parts.length === 0) return input;
    if (parts.length === 1) return parts[0]!;
    return { type: 'MultiPolygon', coordinates: parts.map((part) => part.coordinates) };
  };

  let working = geometry;
  for (let pass = 0; pass < 3; pass += 1) {
    const vertexCount = maxRingVertexCount(working);
    if (vertexCount <= CDN_DENSE_RING_VERTEX_THRESHOLD) break;
    working = simplifyGeometry(working, presimplifyToleranceFor(vertexCount));
  }
  return working;
}
const CDN_MIN_PART_AREA_FRACTION = 0.005;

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

/** Drop tiny island fragments before optimize/cap — critical for BC/Scotland coastlines. */
export function trimMultipolygonForCdn(geometry: MultiPolygon): Polygon | MultiPolygon {
  const ranked = geometry.coordinates
    .map((coords) => ({ coords, area: ringAreaM2(coords[0] ?? []) }))
    .filter((part) => part.area > 0)
    .sort((left, right) => right.area - left.area);

  if (ranked.length === 0) return geometry;

  const minArea = ranked[0]!.area * CDN_MIN_PART_AREA_FRACTION;
  const kept = ranked
    .filter((part) => part.area >= minArea)
    .slice(0, CDN_MAX_MULTIPOLYGON_PARTS);

  if (kept.length === 1) {
    return { type: 'Polygon', coordinates: kept[0]!.coords };
  }

  return {
    type: 'MultiPolygon',
    coordinates: kept.map((part) => part.coords),
  };
}

export function keepLargestPolygonPart(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  if (geometry.type === 'Polygon') return geometry;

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



function presimplifyOversizedMultipolygonParts(geometry: MultiPolygon): MultiPolygon {
  return {
    type: 'MultiPolygon',
    coordinates: geometry.coordinates.map((coords) => {
      const ringLength = coords[0]?.length ?? 0;
      if (ringLength <= 900) return coords;

      const tolerance = ringLength > 5000 ? 0.03 : ringLength > 2000 ? 0.02 : 0.01;
      try {
        const part: Feature<Polygon> = {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: coords },
        };
        const simplified = simplifyTurf(part, { tolerance, highQuality: false });
        const ring = simplified.geometry.coordinates[0];
        if (!ring || ring.length < 4) return coords;
        return simplified.geometry.coordinates;
      } catch {
        return coords;
      }
    }),
  };
}

/** Cap admin-1 outlines without collapsing archipelago coastlines to unusable trapezoids. */
export function capAdmin1OutlineVertices(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  let working: Polygon | MultiPolygon = geometry;
  const inputCount = maxRingVertexCount(working);
  if (inputCount <= 900) return working;

  if (working.type === 'MultiPolygon') {
    working = presimplifyOversizedMultipolygonParts(working);
    if (maxRingVertexCount(working) <= 8000) return working;
  }

  const capped = capStateOutlineVertices(working);
  const cappedCount = maxRingVertexCount(capped);
  if (cappedCount >= Math.min(120, Math.floor(inputCount * 0.15))) {
    return capped;
  }

  const loosened = simplifyTurf(
    { type: 'Feature', properties: {}, geometry: working },
    { tolerance: 0.045, highQuality: false }
  ).geometry as Polygon | MultiPolygon;
  const optimized = optimizeCdnOutlineGeometry(loosened);
  if (maxRingVertexCount(optimized) <= 900) return optimized;
  return capStateOutlineVertices(optimized);
}

export function simplifyAdmin1OutlineGeometry(
  geometry: Polygon | MultiPolygon,
  options: {
    allowMultiPolygon?: boolean;
  } = {}
): Polygon | MultiPolygon {
  let working: Polygon | MultiPolygon = geometry;
  if (working.type === 'MultiPolygon') {
    working = trimMultipolygonForCdn(working);
  }
  if (!options.allowMultiPolygon && working.type === 'MultiPolygon') {
    working = keepLargestPolygonPart(working);
  }
  working = presimplifyDenseGeometry(working);
  const optimized = optimizeCdnOutlineGeometry(working);
  if (optimized.type === 'MultiPolygon' && !options.allowMultiPolygon) {
    return keepLargestPolygonPart(optimized);
  }
  if (optimized.type === 'MultiPolygon') {
    return trimMultipolygonForCdn(optimized);
  }
  return optimized;
}
