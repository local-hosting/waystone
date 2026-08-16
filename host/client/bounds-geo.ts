import type { Bounds } from '../types/bounds.js';

function extendBounds(bounds: Bounds | null, lng: number, lat: number): Bounds {
  if (!bounds) return [lng, lat, lng, lat];
  return [
    Math.min(bounds[0], lng),
    Math.min(bounds[1], lat),
    Math.max(bounds[2], lng),
    Math.max(bounds[3], lat),
  ];
}

function walkCoordinates(coords: unknown, bounds: Bounds | null): Bounds | null {
  if (!Array.isArray(coords)) return bounds;
  if (coords.length >= 2 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    return extendBounds(bounds, coords[0], coords[1]);
  }
  let next = bounds;
  for (const part of coords) {
    next = walkCoordinates(part, next);
  }
  return next;
}

export function getBounds(
  input: GeoJSON.Feature | GeoJSON.FeatureCollection | GeoJSON.Geometry
): Bounds | null {
  if ('type' in input && input.type === 'FeatureCollection') {
    let bounds: Bounds | null = null;
    for (const feature of input.features) {
      if (feature.geometry) {
        bounds = walkCoordinates((feature.geometry as GeoJSON.Geometry & { coordinates: unknown }).coordinates, bounds);
      }
    }
    return bounds;
  }

  if ('type' in input && input.type === 'Feature') {
    if (!input.geometry) return null;
    return walkCoordinates((input.geometry as GeoJSON.Geometry & { coordinates: unknown }).coordinates, null);
  }

  if ('coordinates' in input) {
    return walkCoordinates(input.coordinates, null);
  }

  return null;
}
