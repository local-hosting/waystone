import { describe, expect, it } from 'vitest';

import { cellToParent } from 'h3-js';

import { h3ToBoundary } from '../../../src/geometry/boundary';
import { coordinatesToH3, h3GetResolution, h3ToCoordinates } from '../../../src/geometry/core';
import {
  approximateViewportBoundsFromCenterZoom,
  viewportPixelFromLngLat,
} from '../../../src/viewport/map-viewport';
import { h3PanLockResolutionFromMapZoom } from '../../../src/geometry/resolution-from-zoom';
import {
  h3PanLockResolutionContainingViewport,
  mapViewportCornersLngLat,
  pointInLatLngRing,
} from '../../../src/viewport/h3-pan-lock-resolution-containing-viewport';
import {
  MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION,
  MAP_CLICK_SCOPE_INNER_RESOLUTION_DELTA,
  mapCameraScopeH3Cells,
  mapCameraScopeInnerH3CellAtLngLat,
  mapClickScopeH3Cells,
  mapFrameH3Cell,
  mapFrameHexBoundary,
  panLockH3CellFromMapCamera,
  type MapCameraScopeViewport,
} from '../../../src/viewport/map-camera-scope-cells';

describe('mapCameraScopeH3Cells', () => {
  const viewport: MapCameraScopeViewport = {
    center: [-84.9105, 35.42458],
    zoom: 7.25,
  };

  it('sets outer from zoom and inner one resolution finer at the camera center', () => {
    const { inner, outer } = mapCameraScopeH3Cells(viewport);
    const outerRes = h3PanLockResolutionFromMapZoom(viewport.zoom);
    const [lng, lat] = viewport.center;
    expect(h3GetResolution(outer)).toBe(outerRes);
    expect(h3GetResolution(inner)).toBe(
      Math.min(MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION, outerRes + 1),
    );
    expect(outer).toBe(coordinatesToH3(outerRes)([lat, lng]));
    expect(inner).toBe(
      coordinatesToH3(
        Math.min(MAP_CAMERA_SCOPE_INNER_MAX_RESOLUTION, outerRes + 1),
      )([lat, lng]),
    );
    if (outerRes < 15) {
      expect(h3GetResolution(inner)).toBeGreaterThan(h3GetResolution(outer));
    }
  });

  it('panLockH3CellFromMapCamera returns the outer cell', () => {
    expect(panLockH3CellFromMapCamera(viewport)).toBe(mapCameraScopeH3Cells(viewport).outer);
  });

  it('uses viewport containment resolution for outer when canvas size is known', () => {
    const sizedViewport: MapCameraScopeViewport = {
      center: [-84.9, 35.4],
      zoom: 10,
    };
    const size = { widthPx: 512, heightPx: 384 };
    const containing = h3PanLockResolutionContainingViewport(sizedViewport, size);
    const { outer } = mapCameraScopeH3Cells(sizedViewport, size);
    expect(h3GetResolution(outer)).toBe(containing);
  });

  it('mapCameraScopeInnerH3CellAtLngLat uses inner resolution at the click point, not the viewport center', () => {
    const viewport: MapCameraScopeViewport = {
      center: [-84.9105, 35.42458],
      zoom: 7.25,
    };
    const clickLngLat: readonly [number, number] = [-84.2, 35.9];
    const { inner: centerInner } = mapCameraScopeH3Cells(viewport);
    const clickInner = mapCameraScopeInnerH3CellAtLngLat(viewport, clickLngLat);
    expect(h3GetResolution(clickInner)).toBe(h3GetResolution(centerInner));
    expect(clickInner).not.toBe(centerInner);
    const [clickLng, clickLat] = clickLngLat;
    expect(clickInner).toBe(
      coordinatesToH3(h3GetResolution(clickInner))([clickLat, clickLng]),
    );
  });

  it('mapClickScopeH3Cells puts inner at the click and outer on the map frame', () => {
    const sizedViewport: MapCameraScopeViewport = {
      center: [-84.9, 35.4],
      zoom: 10,
    };
    const size = { widthPx: 512, heightPx: 384 };
    const clickLngLat: readonly [number, number] = [-84.75, 35.32];
    const pair = mapClickScopeH3Cells(sizedViewport, clickLngLat, size);
    const frame = mapFrameH3Cell(sizedViewport, size);
    const outerResolution = h3GetResolution(pair.outer);
    expect(cellContainsViewport(pair.outer, sizedViewport, size)).toBe(true);
    expect(cellContainsCell(pair.outer, pair.inner)).toBe(true);
    expect(h3GetResolution(pair.inner)).toBeGreaterThan(outerResolution);
    expect(pair.inner).toBe(
      coordinatesToH3(h3GetResolution(pair.inner))([clickLngLat[1], clickLngLat[0]]),
    );
    expect(outerResolution).toBe(h3GetResolution(frame));
  });

  it('mapFrameH3Cell is the finest camera cell that contains the viewport', () => {
    const viewport: MapCameraScopeViewport = { center: [-74.006, 40.7128], zoom: 11 };
    const size = { widthPx: 550, heightPx: 702 };
    const frame = mapFrameH3Cell(viewport, size);
    const res = h3GetResolution(frame);
    const [lng, lat] = viewport.center;
    expect(cellContainsViewport(frame, viewport, size)).toBe(true);
    for (let finer = res + 1; finer <= 15; finer++) {
      expect(cellContainsViewport(coordinatesToH3(finer)([lat, lng]), viewport, size)).toBe(false);
    }
    expect(
      h3GetResolution(mapClickScopeH3Cells(viewport, [-73.95, 40.75], size).inner),
    ).toBeGreaterThan(res);
  });

  it('mapFrameH3Cell coarsens so a zoomed-out viewport stays covered', () => {
    const lat = 45.51339;
    const lng = -78.91858;
    const viewport: MapCameraScopeViewport = { center: [lng, lat], zoom: 3.81 };
    const size = {
      widthPx: 600,
      heightPx: 551,
      cornersLngLat: [
        [-96.20007432294582, 56.21577677086111],
        [-61.62562764890893, 56.21577677086111],
        [-65.6394525208324, 35.59459378575524],
        [-92.18890821956947, 35.59459378575524],
      ] as const,
    };
    const frame = mapFrameH3Cell(viewport, size);
    const res = h3GetResolution(frame);
    if (cellContainsViewport(frame, viewport, size)) {
      expect(res).toBeLessThan(3);
      for (let finer = res + 1; finer <= 15; finer++) {
        expect(cellContainsViewport(coordinatesToH3(finer)([lat, lng]), viewport, size)).toBe(false);
      }
      return;
    }
    expect(res).toBe(0);
  });

  it('mapFrameH3Cell ignores horizon corners from a pitched world view', () => {
    const viewport: MapCameraScopeViewport = { center: [154.559, 0], zoom: 0.09 };
    const size = {
      widthPx: 527,
      heightPx: 545,
      cornersLngLat: [
        [-6363.511563821052, 89.9999912927579],
        [-4518.219588057845, 90],
        [440.9385503365978, -38.10138111738074],
        [359.8633485442135, -86.73663382501661],
      ] as const,
    };
    const frame = mapFrameH3Cell(viewport, size);
    expect(h3GetResolution(frame)).toBeGreaterThanOrEqual(0);
    expect(h3GetResolution(frame)).toBeLessThanOrEqual(15);
  });

  it('mapFrameH3Cell uses a coarser camera cell when the finer level misses a corner', () => {
    const lat = 40.7578;
    const lng = -74.006;
    const viewport: MapCameraScopeViewport = { center: [lng, lat], zoom: 10 };
    const size = { widthPx: 550, heightPx: 702 };
    const frame = mapFrameH3Cell(viewport, size);
    const frameRes = h3GetResolution(frame);
    expect(cellContainsViewport(frame, viewport, size)).toBe(true);
    expect(cellContainsViewport(coordinatesToH3(frameRes + 1)([lat, lng]), viewport, size)).toBe(
      false,
    );
  });

  it('mapFrameH3Cell grows geographically as the map zooms out', () => {
    const size = { widthPx: 600, heightPx: 551 };
    const span = (zoom: number) => {
      const viewport: MapCameraScopeViewport = { center: [-74.032, 40.66], zoom };
      const ring = h3ToBoundary(mapFrameH3Cell(viewport, size));
      const lats = ring.map(([lat]) => lat);
      const lngs = ring.map(([, lng]) => lng);
      return Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
    };
    expect(span(5)).toBeGreaterThan(span(8));
    expect(span(8)).toBeGreaterThan(span(11));
  });

  it('mapFrameHexBoundary covers the viewport and stays just large enough as zoom changes', () => {
    const widthPx = 600;
    const heightPx = 551;
    for (const zoom of [2, 5, 8, 11]) {
      const viewport: MapCameraScopeViewport = { center: [-74.032, 40.66], zoom };
      const size = { widthPx, heightPx };
      const bounds = approximateViewportBoundsFromCenterZoom(40.66, -74.032, zoom, widthPx, heightPx);
      const ring = mapFrameHexBoundary(viewport, size);
      const corners = [
        [bounds.west, bounds.north],
        [bounds.east, bounds.north],
        [bounds.east, bounds.south],
        [bounds.west, bounds.south],
      ] as const;
      const hexRing = ring.map(([lng, lat]) => {
        const [xPx, yPx] = viewportPixelFromLngLat(40.66, -74.032, zoom, widthPx, heightPx, lng, lat);
        return [yPx, xPx] as [number, number];
      });
      let farthestPx = 0;
      for (const [lng, lat] of corners) {
        const [xPx, yPx] = viewportPixelFromLngLat(40.66, -74.032, zoom, widthPx, heightPx, lng, lat);
        expect(pointInLatLngRing(yPx, xPx, hexRing)).toBe(true);
        farthestPx = Math.max(farthestPx, Math.hypot(xPx - widthPx / 2, yPx - heightPx / 2));
      }
      const [vertexX, vertexY] = viewportPixelFromLngLat(
        40.66,
        -74.032,
        zoom,
        widthPx,
        heightPx,
        ring[0]?.[0] ?? 0,
        ring[0]?.[1] ?? 0,
      );
      const radius = Math.hypot(vertexX - widthPx / 2, vertexY - heightPx / 2);
      expect(radius).toBeGreaterThan(farthestPx);
      expect(radius).toBeLessThan(farthestPx / (Math.sqrt(3) / 2) + 4);
    }
  });

  it('mapFrameHexBoundary stays on the map and covers a world-scale frame', () => {
    const viewport: MapCameraScopeViewport = { center: [-94.90032, -5.91809], zoom: 0.81 };
    const size = { widthPx: 654, heightPx: 603 };
    const ring = mapFrameHexBoundary(viewport, size);
    const lats = ring.map(([, lat]) => lat);
    expect(Math.min(...lats)).toBeGreaterThanOrEqual(-90);
    expect(Math.max(...lats)).toBeLessThanOrEqual(90);
    const corners = mapViewportCornersLngLat(viewport, size);
    expect(corners).not.toBeNull();
    const hexRing = ring.map(([lng, lat]) => {
      const [xPx, yPx] = viewportPixelFromLngLat(
        viewport.center[1],
        viewport.center[0],
        viewport.zoom,
        size.widthPx,
        size.heightPx,
        lng,
        lat,
      );
      return [yPx, xPx] as [number, number];
    });
    for (const [lng, lat] of corners ?? []) {
      const [xPx, yPx] = viewportPixelFromLngLat(
        viewport.center[1],
        viewport.center[0],
        viewport.zoom,
        size.widthPx,
        size.heightPx,
        lng,
        lat,
      );
      expect(pointInLatLngRing(yPx, xPx, hexRing)).toBe(true);
    }
  });

  it('mapClickScopeH3Cells centers the outer cell on the selected point', () => {
    const sizedViewport: MapCameraScopeViewport = {
      center: [-84.9, 35.4],
      zoom: 10,
    };
    const size = { widthPx: 512, heightPx: 384 };
    const west = mapClickScopeH3Cells(sizedViewport, [-85.05, 35.45], size);
    const east = mapClickScopeH3Cells(sizedViewport, [-84.75, 35.32], size);
    expect(west.inner).not.toBe(east.inner);
    expect(cellContainsCell(west.outer, west.inner)).toBe(true);
    expect(cellContainsCell(east.outer, east.inner)).toBe(true);
    expect(cellCenterCloserToClick(west.outer, sizedViewport, [-85.05, 35.45])).toBe(true);
    expect(cellCenterCloserToClick(east.outer, sizedViewport, [-84.75, 35.32])).toBe(true);
  });

  it('mapClickScopeH3Cells outer covers the view and fully contains the click cell', () => {
    const viewport: MapCameraScopeViewport = { center: [-74.006, 40.7128], zoom: 11 };
    const size = { widthPx: 550, heightPx: 702 };
    const scope = mapClickScopeH3Cells(viewport, [-73.95, 40.75], size);
    expect(cellContainsViewport(scope.outer, viewport, size)).toBe(true);
    expect(cellContainsCell(scope.outer, scope.inner)).toBe(true);
    expect(h3GetResolution(scope.outer)).toBeLessThan(h3GetResolution(scope.inner));
  });

  it('mapClickScopeH3Cells grows the outer cell until it covers the view and the click', () => {
    const size = { widthPx: 654, heightPx: 684 };
    const zoomedOut: MapCameraScopeViewport = { center: [-81.296, 32.51], zoom: 2.66 };
    const zoomedOutScope = mapClickScopeH3Cells(zoomedOut, [-81.296, 32.51], size);
    expect(h3GetResolution(zoomedOutScope.outer)).toBeLessThan(h3GetResolution(zoomedOutScope.inner));
    expect(cellContainsCell(zoomedOutScope.outer, zoomedOutScope.inner)).toBe(true);

    const farClickViewport: MapCameraScopeViewport = { center: [-74.006, 40.7128], zoom: 8 };
    const farClickScope = mapClickScopeH3Cells(farClickViewport, [5.887, 50.316], size);
    expect(cellContainsViewport(farClickScope.outer, farClickViewport, size)).toBe(true);
  });
});

function cellCenterCloserToClick(
  outer: string,
  viewport: MapCameraScopeViewport,
  clickLngLat: readonly [number, number],
): boolean {
  const [clickLng, clickLat] = clickLngLat;
  const cameraCell = coordinatesToH3(h3GetResolution(outer))([
    viewport.center[1],
    viewport.center[0],
  ]);
  return cellOffsetSq(outer, clickLat, clickLng) <= cellOffsetSq(cameraCell, clickLat, clickLng);
}

function cellOffsetSq(cell: string, lat: number, lng: number): number {
  const [cellLat, cellLng] = h3ToCoordinates(cell);
  const dLat = cellLat - lat;
  const dLng = (cellLng - lng) * Math.cos((lat * Math.PI) / 180);
  return dLat * dLat + dLng * dLng;
}

function cellContainsCell(outer: string, inner: string): boolean {
  const outerRes = h3GetResolution(outer);
  if (h3GetResolution(inner) < outerRes) return false;
  return inner === outer || cellToParent(inner, outerRes) === outer;
}

function cellContainsViewport(
  cell: string,
  viewport: MapCameraScopeViewport,
  size: { widthPx: number; heightPx: number; cornersLngLat?: ReadonlyArray<readonly [number, number]> },
): boolean {
  const corners = mapViewportCornersLngLat(viewport, size);
  if (!corners) return false;
  const ring = h3ToBoundary(cell);
  return corners.every(([lng, lat]) => pointInLatLngRing(lat, lng, ring));
}