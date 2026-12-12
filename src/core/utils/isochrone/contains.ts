import type { FeatureCollection, Geometry, Polygon } from 'geojson';
import { isPointInPolygon } from '../containment/point-in-polygon';

function polygonContains(lat: number, lng: number, polygon: Polygon): boolean {
  return isPointInPolygon([lat, lng], polygon);
}

function geometryContains(lat: number, lng: number, geometry: Geometry | null | undefined): boolean {
  if (!geometry) return false;
  if (geometry.type === 'Polygon') return polygonContains(lat, lng, geometry);
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((rings) =>
      polygonContains(lat, lng, { type: 'Polygon', coordinates: rings }),
    );
  }
  return false;
}

/** True when [lat, lng] falls inside any polygon of an isochrone FeatureCollection. */
export function coordinateInIsochrone(
  collection: FeatureCollection | null | undefined,
  lat: number,
  lng: number,
): boolean {
  if (!collection?.features || !Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return collection.features.some((feature) => geometryContains(lat, lng, feature.geometry));
}
