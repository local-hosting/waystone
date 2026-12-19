import { h3Neighbors } from '../adjacency/neighbors';
import { h3ToBoundary } from '../geometry/boundary';
import { coordinatesToH3, h3GetResolution, h3ToCoordinates } from '../geometry/core';
import { h3ToParent } from '../geometry/hierarchy';
import {
  H3_RESOLUTION_FROM_ZOOM_MAX,
  h3PanLockResolutionFromMapZoom,
} from '../geometry/resolution-from-zoom';
import {
  h3PanLockResolutionContainingViewport,
  mapViewportCornersLngLat,
  pointInLatLngRing,
} from './h3-pan-lock-resolution-containing-viewport';
import { clampMapScopeH3Resolution } from './map-scope-resolution';
import { viewportLngLatFromPixel } from './map-viewport';
import type { MapViewportSizePx } from './map-viewport-h3';

/** Map viewport anchor in WGS84 (`[lng, lat]` — matches MapLibre camera center). */
export type MapCameraScopeViewport = {
  center: readonly [number, number];
  zoom: number;
};

export type MapCameraScopeH3Cells = { inner: string; outer: string };

/** Finer resolution step for the inner geo-scope hex relative to the outer pan-lock hex. */
export const MAP_CAMERA_SCOPE_INNER_RESOLUTION_DELTA = 1;

/** Catalog/inner scope stays readable instead of collapsing to 1 m-class H3 cells at high zoom. */
export const MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION = 13;

/**
 * Inner (catalog) + outer (pan-lock) hex pair from a map viewport.
 * Inverse of {@link h3CellToMapView} for hosts that save scope from the live camera.
 */
export function mapCameraScopeH3Cells(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): MapCameraScopeH3Cells {
  const [lng, lat] = viewport.center;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    throw new Error('map camera center required');
  }
  const outerResolution = clampMapScopeH3Resolution(
    resolveMapCameraScopeOuterResolution(viewport, viewportSizePx),
  );
  const innerResolution = mapCameraScopeInnerResolution(outerResolution);
  return {
    outer: coordinatesToH3(outerResolution)([lat, lng]),
    inner: coordinatesToH3(innerResolution)([lat, lng]),
  };
}

/**
 * Catalog inner cell at map click / pointer — same resolution as Save, anchored at lng/lat.
 */
export function mapCameraScopeInnerH3CellAtLngLat(
  viewport: MapCameraScopeViewport,
  lngLat: readonly [number, number],
  viewportSizePx?: MapViewportSizePx | null,
): string {
  const [lng, lat] = lngLat;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    throw new Error('lng/lat required for inner scope cell');
  }
  const outerResolution = clampMapScopeH3Resolution(
    resolveMapCameraScopeOuterResolution(viewport, viewportSizePx),
  );
  const innerResolution = mapCameraScopeInnerResolution(outerResolution);
  return coordinatesToH3(innerResolution)([lat, lng]);
}

/**
 * Click marker resolution step below the frame cell. Each step is ~2.6× smaller across,
 * so two steps give a marker about 1/7 of the frame.
 */
export const MAP_CLICK_SCOPE_INNER_RESOLUTION_DELTA = 2;

/**
 * Smallest cell at the camera that still covers the visible frame: the finest
 * resolution whose center cell contains all four viewport corners. Continental
 * frames may use resolutions 0–1 so the hex can keep covering the canvas when
 * zoomed out. The pan-lock cell uses the same containment idea, but stays at
 * country scale because `setMaxBounds` needs room to pan.
 */
export function mapFrameH3Cell(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): string {
  const [lng, lat] = viewport.center;
  const corners = viewportSizePx ? mapViewportCornersLngLat(viewport, viewportSizePx) : null;
  if (!corners) return mapCameraScopeH3Cells(viewport).outer;
  const frameRing = corners.map(([cornerLng, cornerLat]) => [cornerLat, cornerLng] as [number, number]);
  for (let res = H3_RESOLUTION_FROM_ZOOM_MAX; res >= 0; res--) {
    const covering = bestCenteredContainingCell(lat, lng, res, frameRing);
    if (covering) return covering;
  }
  return coordinatesToH3(0)([lat, lng]);
}

/**
 * Smallest hex that covers the visible frame, centered on the camera and
 * oriented like {@link mapFrameH3Cell}. Returns a closed `[lng, lat]` ring.
 */
export function mapFrameHexBoundary(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): Array<[number, number]> {
  const cell = mapFrameH3Cell(viewport, viewportSizePx);
  const widthPx = viewportSizePx?.widthPx;
  const heightPx = viewportSizePx?.heightPx;
  if (
    typeof widthPx !== 'number' ||
    typeof heightPx !== 'number' ||
    !Number.isFinite(widthPx) ||
    !Number.isFinite(heightPx) ||
    widthPx <= 0 ||
    heightPx <= 0
  ) {
    return closeLngLatRing(h3ToBoundary(cell).map(([vertexLat, vertexLng]) => [vertexLng, vertexLat]));
  }
  const [centerLng, centerLat] = viewport.center;
  const startAngle = frameHexStartAngle(cell, centerLat, centerLng, viewport.zoom);
  const radiusPx = coveringFrameHexRadiusPx(widthPx, heightPx, startAngle);
  return frameHexRing(centerLat, centerLng, viewport.zoom, widthPx, heightPx, startAngle, radiusPx);
}

/**
 * Click pair: inner is a marker-sized cell under the click; outer is the finest real
 * H3 that covers the current map view, contains that inner cell, and sits closest
 * to the selected point.
 */
export function mapClickScopeH3Cells(
  viewport: MapCameraScopeViewport,
  clickLngLat: readonly [number, number],
  viewportSizePx?: MapViewportSizePx | null,
): MapCameraScopeH3Cells {
  const [lng, lat] = clickLngLat;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    throw new Error('lng/lat required for click scope cells');
  }
  const innerResolution = Math.min(
    MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION,
    h3GetResolution(mapFrameFitH3Cell(viewport, viewportSizePx)) +
      MAP_CLICK_SCOPE_INNER_RESOLUTION_DELTA,
  );
  const inner = coordinatesToH3(innerResolution)([lat, lng]);
  return { inner, outer: mapClickScopeOuterH3Cell(viewport, inner, [lng, lat], viewportSizePx) };
}

/**
 * Larger click-scope cell: the finest real H3 that covers the current map view
 * and fully encompasses the small click cell, choosing the candidate whose
 * center is closest to the selected point. When the view is wider than any
 * one cell, keep the ancestor of the click cell.
 */
function mapClickScopeOuterH3Cell(
  viewport: MapCameraScopeViewport,
  inner: string,
  selectedLngLat: readonly [number, number],
  viewportSizePx?: MapViewportSizePx | null,
): string {
  const points = clickScopeContainmentPoints(viewport, inner, viewportSizePx);
  const viewPoints = clickScopeViewPoints(viewport, viewportSizePx);
  const startRes = Math.max(0, h3GetResolution(inner) - 1);
  let viewCovering: string | null = null;
  for (let res = startRes; res >= 0; res--) {
    const covering = containingCellForPoints(selectedLngLat, res, points);
    if (covering) return covering;
    if (!viewCovering && viewPoints.length > 0) {
      viewCovering = containingCellForPoints(selectedLngLat, res, viewPoints);
    }
  }
  if (viewCovering) return viewCovering;
  const innerRes = h3GetResolution(inner);
  return innerRes > 0 ? h3ToParent(inner, 0) : inner;
}

function clickScopeViewPoints(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): Array<[number, number]> {
  const corners = viewportSizePx ? mapViewportCornersLngLat(viewport, viewportSizePx) : null;
  return (corners ?? []).map(([cornerLng, cornerLat]) => [cornerLat, cornerLng] as [number, number]);
}

function clickScopeContainmentPoints(
  viewport: MapCameraScopeViewport,
  inner: string,
  viewportSizePx?: MapViewportSizePx | null,
): Array<[number, number]> {
  const corners = viewportSizePx ? mapViewportCornersLngLat(viewport, viewportSizePx) : null;
  const [innerLat, innerLng] = h3ToCoordinates(inner);
  return [
    ...(corners ?? []).map(([cornerLng, cornerLat]) => [cornerLat, cornerLng] as [number, number]),
    [innerLat, innerLng],
    ...h3ToBoundary(inner),
  ];
}

function containingCellForPoints(
  selectedLngLat: readonly [number, number],
  resolution: number,
  points: Array<[number, number]>,
): string | null {
  const [lng, lat] = selectedLngLat;
  const origin = coordinatesToH3(resolution)([lat, lng]);
  const candidates = new Set<string>(h3Neighbors(origin, 2));
  for (const [pointLat, pointLng] of points) {
    candidates.add(coordinatesToH3(resolution)([pointLat, pointLng]));
  }
  let best: string | null = null;
  let bestOffset = Number.POSITIVE_INFINITY;
  for (const cell of candidates) {
    if (!cellContainsPoints(cell, points)) continue;
    const offset = cellCenterOffsetSq(cell, lat, lng);
    if (offset < bestOffset || (offset === bestOffset && cell === origin)) {
      best = cell;
      bestOffset = offset;
    }
  }
  return best;
}

function cellContainsPoints(cell: string, points: Array<[number, number]>): boolean {
  const ring = h3ToBoundary(cell);
  if (ring.length < 3) return false;
  return points.every(([lat, lng]) =>
    pointInLatLngRing(lat, longitudeInFrameWindow(lng, ring), ring),
  );
}

/** Largest nearby cell that still fits inside the visible frame; sizes the click marker. */
function mapFrameFitH3Cell(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): string {
  const [lng, lat] = viewport.center;
  const corners = viewportSizePx ? mapViewportCornersLngLat(viewport, viewportSizePx) : null;
  if (!corners) return mapCameraScopeH3Cells(viewport).outer;
  const frameRing = corners.map(([cornerLng, cornerLat]) => [cornerLat, cornerLng] as [number, number]);
  for (let res = 0; res <= H3_RESOLUTION_FROM_ZOOM_MAX; res++) {
    const fitted = bestCenteredFittingCell(lat, lng, res, frameRing);
    if (fitted) return fitted;
  }
  return coordinatesToH3(H3_RESOLUTION_FROM_ZOOM_MAX)([lat, lng]);
}

function bestCenteredFittingCell(
  lat: number,
  lng: number,
  resolution: number,
  frameRing: Array<[number, number]>,
): string | null {
  return bestCenteredCell(lat, lng, resolution, frameRing, h3CellFitsFrame);
}

function bestCenteredContainingCell(
  lat: number,
  lng: number,
  resolution: number,
  frameRing: Array<[number, number]>,
): string | null {
  return bestCenteredCell(lat, lng, resolution, frameRing, h3CellContainsFrame);
}

function bestCenteredCell(
  lat: number,
  lng: number,
  resolution: number,
  frameRing: Array<[number, number]>,
  matches: (cell: string, frameRing: Array<[number, number]>) => boolean,
): string | null {
  const origin = coordinatesToH3(resolution)([lat, lng]);
  let best: string | null = null;
  let bestOffset = Number.POSITIVE_INFINITY;
  for (const cell of h3Neighbors(origin, 1)) {
    if (!matches(cell, frameRing)) continue;
    const offset = cellCenterOffsetSq(cell, lat, lng);
    if (offset < bestOffset || (offset === bestOffset && cell === origin)) {
      best = cell;
      bestOffset = offset;
    }
  }
  return best;
}

function h3CellFitsFrame(cell: string, frameRing: Array<[number, number]>): boolean {
  return h3ToBoundary(cell).every(([vertexLat, vertexLng]) =>
    pointInLatLngRing(vertexLat, longitudeInFrameWindow(vertexLng, frameRing), frameRing),
  );
}

function cellCenterOffsetSq(cell: string, lat: number, lng: number): number {
  const [cellLat, cellLng] = h3ToCoordinates(cell);
  const dLat = cellLat - lat;
  const dLng = (cellLng - lng) * Math.cos((lat * Math.PI) / 180);
  return dLat * dLat + dLng * dLng;
}

function h3CellContainsFrame(cell: string, frameRing: Array<[number, number]>): boolean {
  const cellRing = h3ToBoundary(cell).map(
    ([vertexLat, vertexLng]) =>
      [vertexLat, longitudeInFrameWindow(vertexLng, frameRing)] as [number, number],
  );
  if (cellRing.length < 3) return false;
  return frameRing.every(([cornerLat, cornerLng]) =>
    pointInLatLngRing(cornerLat, cornerLng, cellRing),
  );
}

/** Place a vertex longitude on the same world copy as the frame ring. */
function longitudeInFrameWindow(lng: number, frameRing: Array<[number, number]>): number {
  const ringLngs = frameRing.map(([, ringLng]) => ringLng);
  const minLng = Math.min(...ringLngs);
  const maxLng = Math.max(...ringLngs);
  let next = lng;
  while (next < minLng - 180) next += 360;
  while (next > maxLng + 180) next -= 360;
  if (next < minLng && next + 360 <= maxLng) next += 360;
  if (next > maxLng && next - 360 >= minLng) next -= 360;
  return next;
}

function frameHexStartAngle(
  cell: string,
  centerLat: number,
  centerLng: number,
  zoom: number,
): number {
  const vertex = h3ToBoundary(cell)[0];
  if (!vertex) return 0;
  const worldSizePx = 512 * 2 ** zoom;
  const eastPx = ((vertex[1] - centerLng) * worldSizePx) / 360;
  const northPx = ((centerLat - vertex[0]) * worldSizePx) / 360;
  return Math.atan2(northPx, eastPx);
}

function coveringFrameHexRadiusPx(widthPx: number, heightPx: number, startAngle: number): number {
  const corners: Array<[number, number]> = [
    [0, 0],
    [widthPx, 0],
    [widthPx, heightPx],
    [0, heightPx],
  ];
  const centerX = widthPx / 2;
  const centerY = heightPx / 2;
  let farthestPx = 0;
  for (const [x, y] of corners) {
    farthestPx = Math.max(farthestPx, Math.hypot(x - centerX, y - centerY));
  }
  let low = 0;
  let high = Math.max(1, farthestPx / (Math.sqrt(3) / 2));
  for (let step = 0; step < 16; step++) {
    const mid = (low + high) / 2;
    const ring = pixelHexRing(widthPx, heightPx, startAngle, mid);
    const covers = corners.every(([x, y]) =>
      pointInLatLngRing(y, x, ring.map(([ringX, ringY]) => [ringY, ringX])),
    );
    if (covers) high = mid;
    else low = mid;
  }
  return high + 1;
}

function pixelHexRing(
  widthPx: number,
  heightPx: number,
  startAngle: number,
  radiusPx: number,
): Array<[number, number]> {
  const ring: Array<[number, number]> = [];
  const centerX = widthPx / 2;
  const centerY = heightPx / 2;
  for (let i = 0; i < 6; i++) {
    const angle = startAngle + (i * Math.PI) / 3;
    ring.push([
      centerX + Math.cos(angle) * radiusPx,
      centerY - Math.sin(angle) * radiusPx,
    ]);
  }
  const first = ring[0];
  if (first) ring.push([first[0], first[1]]);
  return ring;
}

function frameHexRing(
  centerLat: number,
  centerLng: number,
  zoom: number,
  widthPx: number,
  heightPx: number,
  startAngle: number,
  radiusPx: number,
): Array<[number, number]> {
  return pixelHexRing(widthPx, heightPx, startAngle, radiusPx).map(([xPx, yPx]) =>
    viewportLngLatFromPixel(centerLat, centerLng, zoom, widthPx, heightPx, xPx, yPx),
  );
}

function closeLngLatRing(ring: Array<[number, number]>): Array<[number, number]> {
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (!first || (last && last[0] === first[0] && last[1] === first[1])) return ring;
  return [...ring, [first[0], first[1]]];
}

function mapCameraScopeInnerResolution(outerResolution: number): number {
  return Math.min(
    MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION,
    outerResolution + MAP_CAMERA_SCOPE_INNER_RESOLUTION_DELTA,
  );
}

function resolveMapCameraScopeOuterResolution(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): number {
  const zoomResolution = h3PanLockResolutionFromMapZoom(viewport.zoom);
  if (!viewportSizePx) return zoomResolution;
  try {
    return h3PanLockResolutionContainingViewport(viewport, viewportSizePx);
  } catch {
    return zoomResolution;
  }
}

/** Pan-lock outer H3 cell for `ws-h3` / maxBounds (viewport zoom → resolution). */
export function panLockH3CellFromMapCamera(
  viewport: MapCameraScopeViewport,
  viewportSizePx?: MapViewportSizePx | null,
): string {
  return mapCameraScopeH3Cells(viewport, viewportSizePx).outer;
}