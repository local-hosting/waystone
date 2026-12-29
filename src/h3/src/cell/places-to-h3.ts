import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { coordinatesToH3, validateH3 } from '../geometry/core';
import { h3ToPolygon } from '../geometry/boundary';

export type H3Place = {
  name: string;
  lat: number;
  lng: number;
  /** Stored H3 cell id. When set, that cell is painted as-is. */
  h3?: string;
};

/** Default H3 resolution for a place cell (~1.2 km edge). */
export const PLACE_H3_CELL_RESOLUTION = 7;

function cellForPlace(place: H3Place, resolution: number): string | null {
  if (place.h3 && validateH3(place.h3)) return place.h3;
  if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) return null;
  return coordinatesToH3(resolution)([place.lat, place.lng]);
}

/** One H3 polygon per place. Each place keeps the same cell at `resolution`. */
export function placesToH3FeatureCollection(
  places: H3Place[],
  resolution: number = PLACE_H3_CELL_RESOLUTION,
): FeatureCollection<Polygon> {
  const features: Feature<Polygon>[] = [];
  for (const place of places) {
    const cell = cellForPlace(place, resolution);
    if (!cell) continue;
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
