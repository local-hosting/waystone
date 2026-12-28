import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { coordinatesToH3 } from '../geometry/core';
import { h3ToPolygon } from '../geometry/boundary';
import { h3ResolutionFromZoom, type H3ResolutionFromZoomOptions } from '../geometry/resolution-from-zoom';

export type H3Place = {
  name: string;
  lat: number;
  lng: number;
};

export const PLACE_H3_RESOLUTION_FROM_ZOOM: H3ResolutionFromZoomOptions = { min: 3, max: 7 };

export function placeH3Resolution(
  zoom: number,
  options: H3ResolutionFromZoomOptions = PLACE_H3_RESOLUTION_FROM_ZOOM,
): number {
  return h3ResolutionFromZoom(zoom, options);
}

/** One H3 polygon per place at the resolution for `zoom`. */
export function placesToH3FeatureCollection(
  places: H3Place[],
  zoom: number,
  options?: H3ResolutionFromZoomOptions,
): FeatureCollection<Polygon> {
  const resolution = placeH3Resolution(zoom, options);
  const toCell = coordinatesToH3(resolution);
  const features: Feature<Polygon>[] = [];
  for (const place of places) {
    if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue;
    const cell = toCell([place.lat, place.lng]);
    const geometry = h3ToPolygon(cell);
    if (!geometry) continue;
    features.push({
      type: 'Feature',
      properties: { name: place.name, h3Index: cell },
      geometry,
    });
  }
  return { type: 'FeatureCollection', features };
}

export function boundsForH3FeatureCollection(
  collection: FeatureCollection,
): [number, number, number, number] | null {
  const lngs: number[] = [];
  const lats: number[] = [];
  for (const feature of collection.features) {
    if (feature.geometry?.type !== 'Polygon') continue;
    for (const position of feature.geometry.coordinates[0] ?? []) {
      const lng = position[0];
      const lat = position[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
      lngs.push(lng);
      lats.push(lat);
    }
  }
  if (!lngs.length || !lats.length) return null;
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}
