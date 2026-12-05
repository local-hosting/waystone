/**
 * Dissolve county shapes into state boundary GeoJSON for Globe CDN export.
 *
 * Uses shared TopoJSON arcs (same as DMA dissolve) so state outlines align with
 * county shards; strips union/simplify artifacts from outer rings and holes.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  geojsonToTopology,
  topoGeometriesByProperty,
  topoMerge,
} from '@local-hosting/waystone/core';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { FIPS_TO_STATE } from '../../src/census/fips-to-state.js';
import { optimizeCdnOutlineGeometry } from '../../core/publish/cdn-outline-geometry.js';
import {
  capGeoJsonRingToMaxPoints,
  STATE_OUTLINE_MAX_RING_POINTS,
} from '../../core/publish/globe-shape-vertex-budget.js';

const COUNTY_TOPO_OBJECT = 'counties';

/** Round-only after dissolve — counties are already topology-simplified at ingest. */
export const STATE_SIMPLIFY_TOLERANCE_M = 0;

/** States that may legitimately remain MultiPolygon (islands / detached areas). */
export const MULTIPOLYGON_STATE_CODES = new Set(['ak', 'hi']);

const capOuterRing = (
  ring: number[][],
  maxRingPoints: number = STATE_OUTLINE_MAX_RING_POINTS
): number[][] => capGeoJsonRingToMaxPoints(ring, maxRingPoints);

export function capStateOutlineVertices(
  geometry: Polygon | MultiPolygon,
  maxRingPoints: number = STATE_OUTLINE_MAX_RING_POINTS
): Polygon | MultiPolygon {
  if (geometry.type === 'Polygon') {
    const outer = geometry.coordinates[0];
    if (!outer?.length) return geometry;
    return { type: 'Polygon', coordinates: [capOuterRing(outer, maxRingPoints)] };
  }

  return {
    type: 'MultiPolygon',
    coordinates: geometry.coordinates.map((polygon) => {
      const outer = polygon[0];
      return outer?.length ? [capOuterRing(outer, maxRingPoints)] : polygon;
    }),
  };
}

type CountyTopoIndex = {
  geometryByFips: ReturnType<typeof topoGeometriesByProperty<{ fips?: string }>>;
  topology: ReturnType<typeof geojsonToTopology>;
};

function groupCountiesByStateFips(
  features: CountyFeature[]
): Map<string, CountyFeature[]> {
  const groups = new Map<string, CountyFeature[]>();
  for (const feature of features) {
    const fips = feature.properties?.fips;
    if (!fips) continue;
    const stateFips = String(fips).slice(0, 2).padStart(2, '0');
    const bucket = groups.get(stateFips) ?? [];
    bucket.push(feature);
    groups.set(stateFips, bucket);
  }
  return groups;
}

function buildCountyTopoIndex(features: CountyFeature[]): CountyTopoIndex {
  const sorted = [...features]
    .filter((feature) => feature.properties?.fips && feature.geometry)
    .sort((left, right) =>
      String(left.properties?.fips).localeCompare(String(right.properties?.fips))
    );

  const collection: FeatureCollection<Polygon | MultiPolygon> = {
    type: 'FeatureCollection',
    features: sorted as Feature<Polygon | MultiPolygon>[],
  };
  const topology = geojsonToTopology({ [COUNTY_TOPO_OBJECT]: collection });
  const geometryByFips = topoGeometriesByProperty(
    topology,
    COUNTY_TOPO_OBJECT,
    sorted,
    'fips'
  );
  return { topology, geometryByFips };
}

function normalizeMergedGeometry(geometry: MultiPolygon): Polygon | MultiPolygon {
  if (geometry.coordinates.length === 1) {
    return { type: 'Polygon', coordinates: geometry.coordinates[0]! };
  }
  return geometry;
}

function dissolveCountiesForState(
  countyTopo: CountyTopoIndex,
  counties: CountyFeature[]
): Polygon | MultiPolygon | null {
  const topoObjects = counties
    .map((county) => countyTopo.geometryByFips.get(county.properties?.fips?.trim() ?? ''))
    .filter((geometry): geometry is NonNullable<typeof geometry> => Boolean(geometry?.type));

  if (topoObjects.length === 0) return null;

  try {
    const merged = topoMerge(countyTopo.topology, topoObjects);
    return normalizeMergedGeometry(merged);
  } catch {
    return null;
  }
}

function interiorRingCount(geometry: Polygon | MultiPolygon): number {
  if (geometry.type === 'Polygon') {
    return Math.max(0, geometry.coordinates.length - 1);
  }
  return geometry.coordinates.reduce((count, polygon) => count + Math.max(0, polygon.length - 1), 0);
}

function polygonPartCount(geometry: Polygon | MultiPolygon): number {
  return geometry.type === 'MultiPolygon' ? geometry.coordinates.length : 1;
}

function optimizeStateGeometry(
  geometry: Polygon | MultiPolygon,
  stateCode: string
): Polygon | MultiPolygon {
  let optimized = optimizeCdnOutlineGeometry(geometry);

  if (!MULTIPOLYGON_STATE_CODES.has(stateCode) && polygonPartCount(optimized) > 1) {
    optimized = keepLargestPolygonPart(optimized);
  }

  if (MULTIPOLYGON_STATE_CODES.has(stateCode)) {
    return capStateOutlineVertices(optimized);
  }

  if (optimized.type === 'MultiPolygon' && optimized.coordinates.length === 1) {
    optimized = { type: 'Polygon', coordinates: optimized.coordinates[0]! };
  }

  return capStateOutlineVertices(optimized);
}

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

/** Continental states — drop tiny island fragments after union. */
function keepLargestPolygonPart(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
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

/** One dissolved polygon (or multi-polygon) per state from county inputs. */
export function buildStateBoundariesFromCounties(
  features: CountyFeature[]
): FeatureCollection<Polygon | MultiPolygon> {
  const groups = groupCountiesByStateFips(features);
  const countyTopo = buildCountyTopoIndex(features);
  const stateFeatures: Feature<Polygon | MultiPolygon>[] = [];

  for (const [stateFips, counties] of groups) {
    const stateCode = FIPS_TO_STATE[stateFips];
    if (!stateCode || counties.length === 0) continue;

    const dissolved = dissolveCountiesForState(countyTopo, counties);
    if (!dissolved) continue;

    stateFeatures.push({
      type: 'Feature',
      properties: { stateFips, stateCode },
      geometry: optimizeStateGeometry(dissolved, stateCode),
    });
  }

  stateFeatures.sort((a, b) =>
    String(a.properties?.stateCode ?? '').localeCompare(
      String(b.properties?.stateCode ?? '')
    )
  );

  return { type: 'FeatureCollection', features: stateFeatures };
}

export function stateOutlineGeometryStats(geometry: Polygon | MultiPolygon): {
  type: 'Polygon' | 'MultiPolygon';
  parts: number;
  interiorRings: number;
} {
  return {
    type: geometry.type,
    parts: polygonPartCount(geometry),
    interiorRings: interiorRingCount(geometry),
  };
}
