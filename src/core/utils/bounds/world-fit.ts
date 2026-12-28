import type { Bounds, Feature, FeatureCollection, Geometry } from '../../types/index';

const WORLD_SIZE = 512;
const MAX_MERCATOR_LAT = 85.05112878;

export type LngLatPoint = { lat: number; lng: number };

export type WorldFitCamera = {
  lng: number;
  lat: number;
  zoom: number;
};

export type WorldFitCameraOptions = {
  width: number;
  height: number;
  minZoom: number;
  maxZoom: number;
  padding?: number;
  center?: LngLatPoint;
};

/** Wrap a longitude into [-180, 180). */
export function normalizeLng(lng: number): number {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

function mercatorY(lat: number): number {
  const clamped = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
  return Math.log(Math.tan(Math.PI / 4 + (clamped * Math.PI) / 360));
}

/**
 * Smallest longitude arc covering the given values.
 * `east` may exceed 180 when the arc crosses the antimeridian.
 */
export function unwrapLngSpan(lngs: number[]): { west: number; east: number } | null {
  if (!lngs.length) return null;
  const normalized = lngs.map(normalizeLng).filter(Number.isFinite).sort((a, b) => a - b);
  if (!normalized.length) return null;
  let maxGap = normalized[0] + 360 - normalized[normalized.length - 1];
  let gapAfter = normalized.length - 1;
  for (let index = 0; index < normalized.length - 1; index++) {
    const gap = normalized[index + 1] - normalized[index];
    if (gap > maxGap) {
      maxGap = gap;
      gapAfter = index;
    }
  }
  const west = normalized[(gapAfter + 1) % normalized.length];
  let east = normalized[gapAfter];
  if (east < west) east += 360;
  if (west === east) return { west: west - 0.01, east: east + 0.01 };
  if (![west, east].every(Number.isFinite) || west >= east) return null;
  return { west, east };
}

function walkCoords(coords: unknown, visit: (lng: number, lat: number) => void): void {
  if (!Array.isArray(coords) || !coords.length) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1]);
    return;
  }
  for (const child of coords) walkCoords(child, visit);
}

function boundsFromLngLatLists(lngs: number[], lats: number[]): Bounds | null {
  if (!lngs.length || !lats.length) return null;
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  if (![south, north].every(Number.isFinite) || south >= north) return null;
  const span = unwrapLngSpan(lngs);
  if (!span) return null;
  return [span.west, south, span.east, north];
}

/** Bounds covering points, using the shortest longitude arc. */
export function boundsFromLngLats(points: LngLatPoint[]): Bounds | null {
  const lngs: number[] = [];
  const lats: number[] = [];
  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    lngs.push(point.lng);
    lats.push(point.lat);
  }
  return boundsFromLngLatLists(lngs, lats);
}

function collectGeometry(geometry: Geometry | null | undefined, lngs: number[], lats: number[]): void {
  if (!geometry) return;
  if (geometry.type === 'GeometryCollection') {
    for (const child of geometry.geometries) collectGeometry(child, lngs, lats);
    return;
  }
  walkCoords(geometry.coordinates, (lng, lat) => {
    lngs.push(lng);
    lats.push(lat);
  });
}

/** Bounds covering GeoJSON features or a collection, using the shortest longitude arc. */
export function boundsFromGeoJson(
  input: Feature | Feature[] | FeatureCollection | Geometry | Geometry[],
): Bounds | null {
  const lngs: number[] = [];
  const lats: number[] = [];
  if (Array.isArray(input)) {
    for (const item of input) {
      if (item && typeof item === 'object' && 'type' in item && item.type === 'Feature') {
        collectGeometry(item.geometry, lngs, lats);
      } else {
        collectGeometry(item as Geometry, lngs, lats);
      }
    }
  } else if (input.type === 'FeatureCollection') {
    for (const feature of input.features) collectGeometry(feature.geometry, lngs, lats);
  } else if (input.type === 'Feature') {
    collectGeometry(input.geometry, lngs, lats);
  } else {
    collectGeometry(input, lngs, lats);
  }
  return boundsFromLngLatLists(lngs, lats);
}

/** Expand bounds by a fraction of each span, with a minimum pad in degrees. */
export function padBounds(bounds: Bounds, fraction = 0.18, minPad = 0.012): Bounds {
  const [west, south, east, north] = bounds;
  const latPad = Math.max((north - south) * fraction, minPad);
  const lngPad = Math.max((east - west) * fraction, minPad);
  return [west - lngPad, south - latPad, east + lngPad, north + latPad];
}

function visibleLngSpan(width: number, zoom: number): number {
  return (width / (WORLD_SIZE * 2 ** zoom)) * 360;
}

/** Camera that frames world-scale bounds without wrapping past the antimeridian. */
export function worldFitCamera(bounds: Bounds, options: WorldFitCameraOptions): WorldFitCamera | null {
  const [west, south, east, north] = bounds;
  if (![west, south, east, north].every(Number.isFinite) || west >= east || south >= north) return null;
  const width = Math.max(options.width, 1);
  const height = Math.max(options.height, 1);
  const pad = options.padding ?? 40;
  const lngSpan = Math.min(Math.max(east - west, 0.01), 360);
  const latSpan = Math.max(mercatorY(north) - mercatorY(south), 0.0001);
  const lngZoom = Math.log2(((width - pad * 2) / WORLD_SIZE) * (360 / lngSpan));
  const latZoom = Math.log2(((height - pad * 2) / WORLD_SIZE) * ((2 * Math.PI) / latSpan));
  let zoom = Math.max(options.minZoom, Math.min(lngZoom, latZoom, options.maxZoom));
  let lng = options.center && Number.isFinite(options.center.lng)
    ? normalizeLng(options.center.lng)
    : normalizeLng((west + east) / 2);
  const lat = options.center && Number.isFinite(options.center.lat)
    ? options.center.lat
    : (south + north) / 2;
  const vis = visibleLngSpan(width, zoom);
  if (vis >= 359 || lngSpan > 180) {
    zoom = options.minZoom;
  } else {
    const half = vis / 2;
    if (lng - half < -180 || lng + half > 180) {
      const maxVis = 2 * Math.min(lng + 180, 180 - lng);
      const fitZoom = Math.log2((width / WORLD_SIZE) * (360 / Math.max(maxVis, 1)));
      zoom = Math.min(options.maxZoom, Math.max(zoom, fitZoom, options.minZoom));
      const fittedHalf = visibleLngSpan(width, zoom) / 2;
      lng = Math.max(-180 + fittedHalf, Math.min(180 - fittedHalf, lng));
    }
  }
  if (![lng, lat, zoom].every(Number.isFinite)) return null;
  return { lng, lat, zoom };
}
