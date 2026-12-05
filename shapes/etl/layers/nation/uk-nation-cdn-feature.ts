/**
 * UK nation boundary GeoJSON for Globe CDN — ONS Countries layer.
 */

import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { capAdmin1OutlineVertices, simplifyAdmin1OutlineGeometry } from '../../core/publish/admin1-outline-geometry.js';

export type UkNationBoundaryFeature = Feature<
  Polygon | MultiPolygon,
  { ctry23cd: string; stateCode: string; stateFips: string; name: string }
>;

/** Archipelago nations that may remain MultiPolygon after trim. */
export const UK_MULTIPOLYGON_NATION_CODES = new Set(['sct', 'wls']);

export function toUkNationCdnFeature(
  feature: Feature<Polygon | MultiPolygon>
): UkNationBoundaryFeature | null {
  const props = feature.properties ?? {};
  const stateCode = String(props.stateCode ?? '').toLowerCase();
  const ctry23cd = String(props.ctry23cd ?? '').trim();
  if (!stateCode || !ctry23cd) return null;

  const name = String(props.name ?? stateCode.toUpperCase()).trim();
  const geometry = feature.geometry;
  if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return null;

  const optimized = capAdmin1OutlineVertices(
    simplifyAdmin1OutlineGeometry(geometry, {
      allowMultiPolygon: UK_MULTIPOLYGON_NATION_CODES.has(stateCode),
    })
  );

  return {
    type: 'Feature',
    id: stateCode,
    properties: {
      ctry23cd,
      stateCode,
      stateFips: ctry23cd,
      name,
    },
    geometry: optimized,
  };
}

export function buildUkNationCdnCollection(
  features: Feature<Polygon | MultiPolygon>[]
): FeatureCollection<Polygon | MultiPolygon> {
  const optimized = features
    .map(toUkNationCdnFeature)
    .filter((feature): feature is UkNationBoundaryFeature => feature != null);

  return { type: 'FeatureCollection', features: optimized };
}
