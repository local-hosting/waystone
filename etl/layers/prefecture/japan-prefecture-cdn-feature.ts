/**
 * Japan prefecture boundary GeoJSON for Globe CDN — Esri JPN_Boundaries_ECM layer.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { capAdmin1OutlineVertices, simplifyAdmin1OutlineGeometry } from '../../core/publish/admin1-outline-geometry.js';

export type JapanPrefectureBoundaryFeature = Feature<
  Polygon | MultiPolygon,
  { ken: string; stateCode: string; stateFips: string; name: string }
>;

/** Island prefectures that may remain MultiPolygon after trim. */
export const JAPAN_MULTIPOLYGON_PREFECTURE_CODES = new Set(['01', '42', '46', '47']);

export function toJapanPrefectureCdnFeature(
  feature: Feature<Polygon | MultiPolygon>
): JapanPrefectureBoundaryFeature | null {
  const props = feature.properties ?? {};
  const stateCode = String(props.stateCode ?? '').trim();
  const ken = String(props.ken ?? stateCode).trim();
  if (!stateCode || !ken) return null;

  const name = String(props.name ?? stateCode).trim();
  const geometry = feature.geometry;
  if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return null;

  const optimized = capAdmin1OutlineVertices(
    simplifyAdmin1OutlineGeometry(geometry, {
      allowMultiPolygon: JAPAN_MULTIPOLYGON_PREFECTURE_CODES.has(stateCode),
    })
  );

  return {
    type: 'Feature',
    id: stateCode,
    properties: {
      ken,
      stateCode,
      stateFips: ken,
      name,
    },
    geometry: optimized,
  };
}

export function buildJapanPrefectureCdnCollection(
  features: Feature<Polygon | MultiPolygon>[]
): FeatureCollection<Polygon | MultiPolygon> {
  const optimized = features
    .map(toJapanPrefectureCdnFeature)
    .filter((feature): feature is JapanPrefectureBoundaryFeature => feature != null);

  return { type: 'FeatureCollection', features: optimized };
}
