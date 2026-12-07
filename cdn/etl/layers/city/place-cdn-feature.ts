/**
 * Place GeoJSON for Globe CDN — slim properties + outline-friendly geometry.
 */

import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { CdnPlaceProperties } from '../../../app/types/place-properties.js';
import type { UsMapRegionId } from '../../src/types/us-map-regions.js';
import type { PlaceDmaAssignment } from '../../src/crosswalk/place-dma-index.js';
import {
  exteriorOnlyGeometry,
  optimizeCdnOutlineGeometry,
} from '../../core/publish/cdn-outline-geometry.js';
import { assertRingVertexBudget } from '../../core/publish/globe-shape-vertex-budget.js';

export type CdnPlaceFeature = Feature<Polygon | MultiPolygon, CdnPlaceProperties>;

export { exteriorOnlyGeometry } from '../../core/publish/cdn-outline-geometry.js';

export function optimizePlaceGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  return optimizeCdnOutlineGeometry(geometry);
}

export function placeGeometryBbox(
  geometry: Polygon | MultiPolygon
): [number, number, number, number] | null {
  const exterior = exteriorOnlyGeometry(geometry);
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const scanRing = (ring: number[][]) => {
    for (const coord of ring) {
      const lng = coord[0];
      const lat = coord[1];
      if (typeof lng !== 'number' || typeof lat !== 'number') continue;
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
    }
  };

  if (exterior.type === 'Polygon') {
    for (const ring of exterior.coordinates) scanRing(ring);
  } else {
    for (const polygon of exterior.coordinates) {
      const outer = polygon[0];
      if (outer) scanRing(outer);
    }
  }

  if (!Number.isFinite(minLng)) return null;
  return [minLng, minLat, maxLng, maxLat];
}

export function assertPlaceGeometryBudget(
  geometry: Polygon | MultiPolygon,
  label: string
): string | null {
  return assertRingVertexBudget(geometry, label);
}

export function toCdnPlaceFeature(
  feature: CdnPlaceFeature,
  dma?: PlaceDmaAssignment
): CdnPlaceFeature {
  const geometry = feature.geometry;
  if (!geometry?.type) return feature;

  const optimized = optimizePlaceGeometry(geometry);
  const budgetError = assertPlaceGeometryBudget(
    optimized,
    feature.properties.slug ?? feature.properties.name
  );
  if (budgetError) {
    throw new Error(budgetError);
  }

  return {
    type: 'Feature',
    geometry: optimized,
    properties: {
      slug: feature.properties.slug,
      name: feature.properties.name,
      geoid: feature.properties.geoid,
      placefp: feature.properties.placefp,
      ...(feature.properties.state ? { state: feature.properties.state } : {}),
      ...(feature.properties.province ? { province: feature.properties.province } : {}),
      ...(feature.properties.territory ? { territory: feature.properties.territory } : {}),
      ...(feature.properties.lsad ? { lsad: feature.properties.lsad } : {}),
      ...(dma?.dmaSlug ? { dmaSlug: dma.dmaSlug } : {}),
      ...(dma?.region ? { region: dma.region as UsMapRegionId } : {}),
    },
  };
}
