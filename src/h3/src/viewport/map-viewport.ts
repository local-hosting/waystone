import type { ViewportBounds } from '../viewport/viewport-bounds';

export type { ViewportBounds } from '../viewport/viewport-bounds';

/** MapLibre, MapTiler and Mapbox GL size zoom 0 as one 512 px tile. */
const GL_TILE_SIZE_PX = 512;

function mercatorYFromLat(lat: number): number {
  const latRadians = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(Math.PI / 4 + latRadians / 2)) / Math.PI) / 2;
}

function latFromMercatorY(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}

/** WGS84 bounds of an unrotated, unpitched GL map from center + zoom + canvas size. */
export function approximateViewportBoundsFromCenterZoom(
  centerLat: number,
  centerLng: number,
  zoom: number,
  viewportWidthPx = 1024,
  viewportHeightPx = 768
): ViewportBounds {
  const worldSizePx = GL_TILE_SIZE_PX * 2 ** zoom;
  const lngSpan = (360 * viewportWidthPx) / worldSizePx;
  const centerY = mercatorYFromLat(centerLat);
  const halfHeight = viewportHeightPx / worldSizePx / 2;
  return {
    west: centerLng - lngSpan / 2,
    east: centerLng + lngSpan / 2,
    south: latFromMercatorY(Math.min(1, centerY + halfHeight)),
    north: latFromMercatorY(Math.max(0, centerY - halfHeight)),
  };
}

/** Inverse of a north-up GL viewport: canvas pixel → `[lng, lat]`. */
export function viewportLngLatFromPixel(
  centerLat: number,
  centerLng: number,
  zoom: number,
  viewportWidthPx: number,
  viewportHeightPx: number,
  xPx: number,
  yPx: number,
): [number, number] {
  const worldSizePx = GL_TILE_SIZE_PX * 2 ** zoom;
  const lng = centerLng + ((xPx - viewportWidthPx / 2) * 360) / worldSizePx;
  const centerY = mercatorYFromLat(centerLat);
  const y = centerY + (yPx - viewportHeightPx / 2) / worldSizePx;
  return [lng, latFromMercatorY(y)];
}

/** Canvas pixel for a north-up GL viewport. */
export function viewportPixelFromLngLat(
  centerLat: number,
  centerLng: number,
  zoom: number,
  viewportWidthPx: number,
  viewportHeightPx: number,
  lng: number,
  lat: number,
): [number, number] {
  const worldSizePx = GL_TILE_SIZE_PX * 2 ** zoom;
  const xPx = viewportWidthPx / 2 + ((lng - centerLng) * worldSizePx) / 360;
  const yPx =
    viewportHeightPx / 2 + (mercatorYFromLat(lat) - mercatorYFromLat(centerLat)) * worldSizePx;
  return [xPx, yPx];
}

export function mapViewportBounds(map: {
  getBounds?: () => {
    getWest: () => number;
    getSouth: () => number;
    getEast: () => number;
    getNorth: () => number;
  };
  getCenter?: () => { lat: number; lng: number };
}): { bounds: ViewportBounds; centerLat: number; centerLng: number } | null {
  const boundsApi = map.getBounds?.();
  const center = map.getCenter?.();
  if (!boundsApi || !center) return null;
  return {
    bounds: {
      west: boundsApi.getWest(),
      south: boundsApi.getSouth(),
      east: boundsApi.getEast(),
      north: boundsApi.getNorth(),
    },
    centerLat: center.lat,
    centerLng: center.lng,
  };
}
