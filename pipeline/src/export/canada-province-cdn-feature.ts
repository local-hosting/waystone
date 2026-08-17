/**
 * Province/territory boundary GeoJSON for Globe CDN — Statistics Canada PR layer.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { optimizeCdnOutlineGeometry } from './cdn-outline-geometry.js';

export type CanadaProvinceBoundaryFeature = Feature<
  Polygon | MultiPolygon,
  { pruid: string; stateCode: string; stateFips: string; name: string }
>;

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

  return {
    type: 'Feature',
    id: stateCode,
    properties: {
      pruid,
      stateCode,
      stateFips: pruid,
      name,
    },
    geometry: optimizeCdnOutlineGeometry(geometry),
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
