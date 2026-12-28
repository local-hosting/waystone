import {
  worldFitCamera,
  type LngLatPoint,
} from '@local-hosting/waystone/core/bounds';
import type { Bounds } from '@local-hosting/waystone/core/types';

export type FitWorldMap = {
  getCanvas?: () => { clientWidth: number; clientHeight: number };
  getMinZoom?: () => number;
  getMaxZoom?: () => number;
  setMinZoom?: (zoom: number) => void;
  setRenderWorldCopies?: (render: boolean) => void;
  setProjection?: (projection: string) => void;
  easeTo?: (options: Record<string, unknown>) => void;
};

export type FitWorldMapElement = HTMLElement & {
  getMap?: () => unknown;
};

export type FitWorldBoundsOptions = {
  duration?: number;
  padding?: number;
  center?: LngLatPoint;
};

function mapFrom(target: FitWorldMap | FitWorldMapElement): FitWorldMap | null {
  if (target && typeof target === 'object' && 'getMap' in target && typeof target.getMap === 'function') {
    return (target.getMap() as FitWorldMap | null) ?? null;
  }
  return target as FitWorldMap;
}

function elementSize(target: FitWorldMap | FitWorldMapElement, map: FitWorldMap): { width: number; height: number } {
  const canvas = map.getCanvas?.();
  const element = target instanceof HTMLElement ? target : null;
  return {
    width: Math.max(canvas?.clientWidth || element?.clientWidth || 1, 1),
    height: Math.max(canvas?.clientHeight || element?.clientHeight || 1, 1),
  };
}

/** Keep a single world copy, mercator projection, and a min zoom that fills the canvas. */
export function lockWorldView(target: FitWorldMap | FitWorldMapElement): void {
  const map = mapFrom(target);
  if (!map) return;
  map.setRenderWorldCopies?.(false);
  map.setProjection?.('mercator');
  const { width } = elementSize(target, map);
  const minZoom = Math.log2(Math.max(width, 1) / 512);
  const currentMin = map.getMinZoom?.() ?? 0;
  if (Number.isFinite(minZoom)) map.setMinZoom?.(Math.max(currentMin, minZoom));
}

/** Frame bounds on a live map, including world-scale and antimeridian spans. */
export function fitWorldBounds(
  target: FitWorldMap | FitWorldMapElement,
  bbox: Bounds,
  options: FitWorldBoundsOptions = {},
): void {
  const map = mapFrom(target);
  if (!map) return;
  lockWorldView(target);
  const { width, height } = elementSize(target, map);
  const camera = worldFitCamera(bbox, {
    width,
    height,
    minZoom: map.getMinZoom?.() ?? 0,
    maxZoom: map.getMaxZoom?.() ?? 22,
    padding: options.padding,
    center: options.center,
  });
  if (!camera) return;
  map.easeTo?.({
    center: [camera.lng, camera.lat],
    zoom: camera.zoom,
    duration: options.duration ?? 0,
    essential: true,
  });
}
