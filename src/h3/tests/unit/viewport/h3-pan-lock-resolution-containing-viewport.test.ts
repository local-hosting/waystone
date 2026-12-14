import { describe, expect, it } from 'vitest';

import { h3GetResolution } from '../../../src/geometry/core';
import { mapCameraScopeH3Cells } from '../../../src/viewport/map-camera-scope-cells';
import { H3_MAP_SCOPE_MIN_RESOLUTION } from '../../../src/viewport/map-scope-resolution';
import {
  h3PanLockResolutionContainingViewport,
  readMapViewportSizePx,
  viewportBoundsContainedInH3CellAtCenter,
} from '../../../src/viewport/h3-pan-lock-resolution-containing-viewport';

describe('readMapViewportSizePx', () => {
  it('uses CSS layout pixels (clientWidth) not backing-store width', () => {
    const size = readMapViewportSizePx({
      getCanvas: () => ({
        width: 1600,
        height: 1200,
        clientWidth: 800,
        clientHeight: 600,
      }),
    });
    expect(size).toEqual({ widthPx: 800, heightPx: 600 });
  });

  it('captures the live map corners from unproject', () => {
    const size = readMapViewportSizePx({
      getCanvas: () => ({ clientWidth: 400, clientHeight: 300 }),
      unproject: ([x, y]) => ({ lng: x / 100, lat: -y / 100 }),
    });
    expect(size?.cornersLngLat).toEqual([
      [0, -0],
      [4, -0],
      [4, -3],
      [0, -3],
    ]);
  });
});

describe('h3PanLockResolutionContainingViewport', () => {
  it('picks a finer resolution when the map canvas is small (viewport fits in a smaller hex)', () => {
    const viewport = { center: [-84.9105, 35.42458] as const, zoom: 7.25 };
    const small = { widthPx: 120, heightPx: 90 };
    const large = { widthPx: 420, heightPx: 320 };
    const smallRes = h3PanLockResolutionContainingViewport(viewport, small);
    const largeRes = h3PanLockResolutionContainingViewport(viewport, large);
    expect(smallRes).toBeGreaterThan(largeRes);
    expect(viewportBoundsContainedInH3CellAtCenter(viewport, smallRes, small)).toBe(true);
    expect(h3GetResolution(mapCameraScopeH3Cells(viewport, small).outer)).toBe(smallRes);
  });

  it('finds a finer containing cell when a coarser level misses the frame', () => {
    const viewport = { center: [-74.006, 40.7128] as const, zoom: 11 };
    const size = { widthPx: 550, heightPx: 702 };
    const res = h3PanLockResolutionContainingViewport(viewport, size);
    expect(viewportBoundsContainedInH3CellAtCenter(viewport, res, size)).toBe(true);
    for (let finer = res + 1; finer <= 15; finer++) {
      expect(viewportBoundsContainedInH3CellAtCenter(viewport, finer, size)).toBe(false);
    }
  });

  it('reports containment for viewport corners inside the center cell', () => {
    const viewport = { center: [-84.9, 35.4] as const, zoom: 10 };
    const res = h3PanLockResolutionContainingViewport(viewport, { widthPx: 512, heightPx: 384 });
    expect(
      viewportBoundsContainedInH3CellAtCenter(viewport, res, { widthPx: 512, heightPx: 384 }),
    ).toBe(true);
  });

  it('falls back to the coarsest map-scope cell when no cell holds the frame', () => {
    const viewport = { center: [-90, 35] as const, zoom: 2 };
    const size = { widthPx: 1200, heightPx: 800 };
    const res = h3PanLockResolutionContainingViewport(viewport, size);
    expect(res).toBe(H3_MAP_SCOPE_MIN_RESOLUTION);
    expect(viewportBoundsContainedInH3CellAtCenter(viewport, res, size)).toBe(false);
  });

  it('fits the supplied corners of a rotated or pitched frame', () => {
    const viewport = { center: [-74.006, 40.7128] as const, zoom: 11 };
    const northUp = { widthPx: 550, heightPx: 702 };
    const pitched = {
      ...northUp,
      cornersLngLat: [
        [-75.2, 41.6],
        [-72.8, 41.6],
        [-73.95, 40.62],
        [-74.06, 40.62],
      ] as const,
    };
    const northUpRes = h3PanLockResolutionContainingViewport(viewport, northUp);
    const pitchedRes = h3PanLockResolutionContainingViewport(viewport, pitched);
    expect(viewportBoundsContainedInH3CellAtCenter(viewport, northUpRes, pitched)).toBe(false);
    expect(pitchedRes).toBeLessThan(northUpRes);
    expect(viewportBoundsContainedInH3CellAtCenter(viewport, pitchedRes, pitched)).toBe(true);
  });

  it('never returns hemispheric resolutions for a continental viewport', () => {
    const viewport = { center: [-90, 35] as const, zoom: 3 };
    const size = { widthPx: 1200, heightPx: 800 };
    const { outer } = mapCameraScopeH3Cells(viewport, size);
    expect(h3GetResolution(outer)).toBeGreaterThanOrEqual(H3_MAP_SCOPE_MIN_RESOLUTION);
  });
});