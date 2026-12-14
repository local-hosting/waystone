import { coordinatesToH3, h3GetResolution } from '../geometry/core';
import { h3ToBoundary } from '../geometry/boundary';
import { H3_RESOLUTION_FROM_ZOOM_MAX } from '../geometry/resolution-from-zoom';
import { unwrapPolygonRingLongitudes } from '../geometry/unwrap-ring-longitudes';
import {
  clampMapScopeH3Resolution,
  H3_MAP_SCOPE_MIN_RESOLUTION,
} from './map-scope-resolution';
import { approximateViewportBoundsFromCenterZoom } from './map-viewport';
import type { MapCameraScopeViewport } from './map-camera-scope-cells';
import type { ViewportBounds } from './viewport-bounds';
import type { MapViewportSizePx } from './map-viewport-h3';

type SizedMapViewportPx = { widthPx: number; heightPx: number };

/** Mercator maps cannot show past this latitude; horizon unprojects land outside it. */
const MAX_VIEWPORT_LAT = 85.05112877980659;

function readSizedMapViewportPx(size: MapViewportSizePx): SizedMapViewportPx | null {
  const widthPx = size.widthPx;
  const heightPx = size.heightPx;
  if (typeof widthPx !== 'number' || typeof heightPx !== 'number') return null;
  if (!Number.isFinite(widthPx) || !Number.isFinite(heightPx) || widthPx <= 0 || heightPx <= 0) {
    return null;
  }
  return { widthPx, heightPx };
}

function usableLiveViewportCorners(
  viewport: MapCameraScopeViewport,
  corners: MapViewportSizePx['cornersLngLat'],
): Array<[number, number]> | null {
  if (!corners || corners.length !== 4) return null;
  const ring: Array<[number, number]> = [];
  for (const [lng, lat] of corners) {
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lat) > MAX_VIEWPORT_LAT) {
      return null;
    }
    ring.push([lng, lat]);
  }
  const unwrapped = unwrapPolygonRingLongitudes(ring);
  const meanLng = unwrapped.reduce((sum, [lng]) => sum + lng, 0) / unwrapped.length;
  const anchorLng = viewport.center[0];
  let shift = 0;
  while (meanLng + shift - anchorLng > 180) shift -= 360;
  while (meanLng + shift - anchorLng < -180) shift += 360;
  return unwrapped.map(([lng, lat]) => [lng + shift, lat]);
}

function boundsCornersLngLat(bounds: ViewportBounds): Array<[number, number]> {
  return [
    [bounds.west, bounds.north],
    [bounds.east, bounds.north],
    [bounds.east, bounds.south],
    [bounds.west, bounds.south],
  ];
}

/**
 * Visible frame corners as `[lng, lat]`: the live map's unprojected corners when
 * {@link readMapViewportSizePx} captured them, else a north-up flat estimate.
 */
export function mapViewportCornersLngLat(
  viewport: MapCameraScopeViewport,
  size: MapViewportSizePx,
): Array<[number, number]> | null {
  const liveCorners = usableLiveViewportCorners(viewport, size.cornersLngLat);
  if (liveCorners) return liveCorners;
  const sized = readSizedMapViewportPx(size);
  if (!sized) return null;
  const [lng, lat] = viewport.center;
  return boundsCornersLngLat(
    approximateViewportBoundsFromCenterZoom(lat, lng, viewport.zoom, sized.widthPx, sized.heightPx),
  );
}

/** Ray-cast point-in-polygon for a single ring (lat, lng vertices). */
export function pointInLatLngRing(lat: number, lng: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i]!;
    const [yj, xj] = ring[j]!;
    const intersects =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function viewportBoundsContainedInH3CellAtCenter(
  viewport: MapCameraScopeViewport,
  resolution: number,
  size: MapViewportSizePx,
): boolean {
  const corners = mapViewportCornersLngLat(viewport, size);
  if (!corners) return false;
  const [lng, lat] = viewport.center;
  const ring = h3ToBoundary(coordinatesToH3(resolution)([lat, lng]));
  if (ring.length < 3) return false;
  return corners.every(([cornerLng, cornerLat]) => pointInLatLngRing(cornerLat, cornerLng, ring));
}

/**
 * Finest (highest) H3 resolution whose center cell still contains the visible map
 * frame — outer shell sized to the map frame. H3 cells do not nest exactly, so a
 * coarser level can miss when a finer one fits; search from fine to coarse. When even
 * the coarsest map-scope level cannot hold the frame (continental views), returns that
 * level; check {@link viewportBoundsContainedInH3CellAtCenter} to tell.
 */
export function h3PanLockResolutionContainingViewport(
  viewport: MapCameraScopeViewport,
  size: MapViewportSizePx,
): number {
  if (!mapViewportCornersLngLat(viewport, size)) {
    throw new Error('map viewport width and height required');
  }
  for (let res = H3_RESOLUTION_FROM_ZOOM_MAX; res >= H3_MAP_SCOPE_MIN_RESOLUTION; res--) {
    if (viewportBoundsContainedInH3CellAtCenter(viewport, res, size)) {
      return clampMapScopeH3Resolution(res);
    }
  }
  return H3_MAP_SCOPE_MIN_RESOLUTION;
}

/** Pan-lock cell at {@link h3PanLockResolutionContainingViewport} for the live map frame. */
export function panLockH3CellContainingMapViewport(
  viewport: MapCameraScopeViewport,
  size: MapViewportSizePx,
): string {
  const resolution = h3PanLockResolutionContainingViewport(viewport, size);
  const [lng, lat] = viewport.center;
  return coordinatesToH3(resolution)([lat, lng]);
}

export function readMapViewportSizePx(map: {
  getCanvas?: () => {
    width?: number;
    height?: number;
    clientWidth?: number;
    clientHeight?: number;
  };
  getContainer?: () => { clientWidth?: number; clientHeight?: number };
  unproject?: (point: [number, number]) => { lng: number; lat: number };
}): MapViewportSizePx | null {
  const canvas = map.getCanvas?.();
  const container = map.getContainer?.();
  const widthPx = canvas?.clientWidth || container?.clientWidth || canvas?.width;
  const heightPx = canvas?.clientHeight || container?.clientHeight || canvas?.height;
  if (!widthPx || !heightPx || widthPx <= 0 || heightPx <= 0) return null;
  if (typeof map.unproject !== 'function') return { widthPx, heightPx };
  const unproject = map.unproject.bind(map);
  const pixels: Array<[number, number]> = [
    [0, 0],
    [widthPx, 0],
    [widthPx, heightPx],
    [0, heightPx],
  ];
  try {
    const cornersLngLat = pixels.map((pixel) => {
      const { lng, lat } = unproject(pixel);
      return [lng, lat] as const;
    });
    return { widthPx, heightPx, cornersLngLat };
  } catch {
    return { widthPx, heightPx };
  }
}