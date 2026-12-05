/**
 * Dissolve county polygons into DMA boundaries — shared TopoJSON arcs + round-only counties.
 */

import * as path from 'path';
import type { FeatureCollection, MultiPolygon as GeoMultiPolygon, Polygon as GeoPolygon } from 'geojson';
import {
  geojsonToTopology,
  isPointInPolygon,
  roundGeometry,
  stripDegenerateInteriorRings,
  topoGeometriesByProperty,
  topoMerge,
  type Feature,
  type LatLon,
  type Polygon,
  type MultiPolygon,
  type Position,
  type Topology,
} from '@local-hosting/waystone/core';
import { writeJson } from '../fs/io.js';
import type { CountyFeature } from '../types/county-feature.js';

export type { CountyFeature } from '../types/county-feature.js';

const COUNTY_TOPO_OBJECT = 'counties';
const GEO_PRECISION = 5;
/**
 * Pre-union Douglas–Peucker breaks shared county borders between adjacent DMAs.
 * Round-only keeps TIGER-matched vertices aligned; republish CDN after rebuild.
 */
export const DMA_SIMPLIFY_TOLERANCE_M = 0;

const STRIP_DEGENERATE_OPTIONS = {
  minHoleWidthM2: 500,
} as const;

type CountyCentroid = {
  dmaSlug: string;
  point: LatLon;
};

type CountyTopoIndex = {
  topology: Topology;
  geometryByFips: ReturnType<typeof topoGeometriesByProperty<{ fips: string }>>;
};

function countyOuterRing(geometry: Polygon | MultiPolygon): Position[] | null {
  if (geometry.type === 'Polygon') {
    return geometry.coordinates[0] ?? null;
  }
  return geometry.coordinates[0]?.[0] ?? null;
}

function ringCentroid(ring: Position[]): LatLon | null {
  if (ring.length < 3) return null;

  let lonSum = 0;
  let latSum = 0;
  let count = 0;
  const last = ring[ring.length - 1];
  const limit = ring.length - (last && ring[0][0] === last[0] && ring[0][1] === last[1] ? 1 : 0);

  for (let i = 0; i < limit; i++) {
    lonSum += ring[i][0];
    latSum += ring[i][1];
    count++;
  }

  if (count === 0) return null;
  return [latSum / count, lonSum / count];
}

function collectCountyCentroids(features: CountyFeature[]): CountyCentroid[] {
  const centroids: CountyCentroid[] = [];

  for (const feature of features) {
    const dmaSlug = feature.properties?.dmaSlug;
    if (!dmaSlug || !feature.geometry) continue;

    const ring = countyOuterRing(feature.geometry);
    if (!ring) continue;

    const point = ringCentroid(ring);
    if (!point) continue;

    centroids.push({ dmaSlug, point });
  }

  return centroids;
}

function holeEnclosesOtherDmaCounty(
  holeRing: Position[],
  dmaSlug: string,
  centroids: readonly CountyCentroid[]
): boolean {
  const holePolygon: Polygon = { type: 'Polygon', coordinates: [holeRing] };

  for (const centroid of centroids) {
    if (centroid.dmaSlug === dmaSlug) continue;
    if (isPointInPolygon(centroid.point, holePolygon)) {
      return true;
    }
  }

  return false;
}

function stripPolygonInteriorRings(
  polygon: Position[][],
  dmaSlug: string,
  centroids: readonly CountyCentroid[]
): Position[][] {
  if (polygon.length <= 1) return polygon;

  const outer = polygon[0];
  const holes = polygon.slice(1).filter((ring) =>
    holeEnclosesOtherDmaCounty(ring, dmaSlug, centroids)
  );

  return holes.length > 0 ? [outer, ...holes] : [outer];
}

/** Drop union artifacts — keep holes only when another DMA's county is fully enclosed. */
export function stripSpuriousDmaInteriorRings(
  geometry: Polygon | MultiPolygon,
  dmaSlug: string,
  centroids: readonly CountyCentroid[]
): Polygon | MultiPolygon {
  if (!geometry?.coordinates) return geometry;

  if (geometry.type === 'Polygon') {
    return {
      ...geometry,
      coordinates: stripPolygonInteriorRings(geometry.coordinates, dmaSlug, centroids),
    };
  }

  return {
    ...geometry,
    coordinates: geometry.coordinates.map((poly: import('geojson').Position[][]) =>
      stripPolygonInteriorRings(poly, dmaSlug, centroids)
    ),
  };
}

export function countInteriorRings(geometry: Polygon | MultiPolygon): number {
  if (geometry.type === 'Polygon') {
    return Math.max(0, geometry.coordinates.length - 1);
  }

  return geometry.coordinates.reduce(
    (total: number, polygon: import('geojson').Position[][]) => total + Math.max(0, polygon.length - 1),
    0
  );
}

function optimizeGeometry(
  geometry: Polygon | MultiPolygon,
  dmaSlug: string,
  centroids: readonly CountyCentroid[]
): Polygon | MultiPolygon {
  const stripped = stripDegenerateInteriorRings(geometry, STRIP_DEGENERATE_OPTIONS);
  return stripSpuriousDmaInteriorRings(stripped, dmaSlug, centroids);
}

/** Round each county once — shared TIGER edges stay identical across adjacent DMAs. */
export function roundCountyGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  return roundGeometry(geometry, GEO_PRECISION) as Polygon | MultiPolygon;
}

export function buildCountyGeometryCache(
  features: readonly CountyFeature[]
): Map<string, Polygon | MultiPolygon> {
  const cache = new Map<string, Polygon | MultiPolygon>();

  for (const feature of features) {
    const fips = feature.properties?.fips?.trim();
    if (!fips || !feature.geometry?.coordinates || cache.has(fips)) continue;
    cache.set(fips, roundCountyGeometry(feature.geometry));
  }

  return cache;
}

function countyFeaturesForTopology(
  countyGeometries: Map<string, Polygon | MultiPolygon>
): CountyFeature[] {
  return [...countyGeometries.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([fips, geometry]) => ({
      type: 'Feature',
      properties: { fips, countyName: fips },
      geometry,
    }));
}

function buildCountyTopoIndex(countyGeometries: Map<string, Polygon | MultiPolygon>): CountyTopoIndex {
  const features = countyFeaturesForTopology(countyGeometries);
  const collection: FeatureCollection<GeoPolygon | GeoMultiPolygon, { fips: string }> = {
    type: 'FeatureCollection',
    features: features as Feature<GeoPolygon | GeoMultiPolygon, { fips: string }>[],
  };
  const topology = geojsonToTopology({ [COUNTY_TOPO_OBJECT]: collection });
  const geometryByFips = topoGeometriesByProperty(topology, COUNTY_TOPO_OBJECT, features, 'fips');
  return { topology, geometryByFips };
}

function normalizeMergedGeometry(geometry: GeoMultiPolygon): Polygon | MultiPolygon {
  if (geometry.coordinates.length === 1) {
    return { type: 'Polygon', coordinates: geometry.coordinates[0] };
  }
  return geometry;
}

function dissolveCountiesForDma(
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

export function buildDmaShapesFromCounties(
  features: CountyFeature[],
  destDir: string
): number {
  const centroids = collectCountyCentroids(features);
  const countyGeometries = buildCountyGeometryCache(features);
  const countyTopo = buildCountyTopoIndex(countyGeometries);
  const byDma = new Map<string, { counties: CountyFeature[]; dmaName: string }>();

  for (const feat of features) {
    const slug = feat.properties?.dmaSlug;
    if (!slug) continue;
    let entry = byDma.get(slug);
    if (!entry) {
      entry = {
        counties: [],
        dmaName: feat.properties?.dmaName ?? '',
      };
      byDma.set(slug, entry);
    }
    entry.counties.push(feat);
  }

  const allFeatures: Feature[] = [];
  let failed = 0;

  for (const [slug, { counties, dmaName }] of byDma) {
    const dissolved = dissolveCountiesForDma(countyTopo, counties);
    if (!dissolved) {
      failed++;
      continue;
    }

    const optimized = optimizeGeometry(dissolved, slug, centroids);

    writeJson(path.join(destDir, `${slug}.json`), {
      slug,
      name: dmaName,
      geometry: optimized,
    });

    allFeatures.push({
      type: 'Feature',
      geometry: optimized,
      properties: { slug, name: dmaName },
    });
  }

  if (failed > 0) {
    console.warn(`  ⚠️  ${failed} DMAs failed to dissolve (topoMerge)`);
  }

  return allFeatures.length;
}
