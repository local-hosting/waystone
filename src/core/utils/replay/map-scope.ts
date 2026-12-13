import {
  H3_MAP_SCOPE_MIN_RESOLUTION,
  compactH3CellId,
  coordinatesToH3,
  expandH3CellId,
  h3GetResolution,
  h3PanLockResolutionFromMapZoom,
} from '@local-hosting/waystone/h3';
import type { MapReplayFrame } from '../../types/replay';
import type { ViewportBounds } from '../viewport';

/**
 * Finest H3 cell that contains every place the replay shows, without padding `f`s.
 * Points are indexed at each resolution, not walked up by parent: H3 children do not nest exactly.
 */
export function outerMapScopeCell(frames: readonly MapReplayFrame[]): string | null {
  const points = frames.flatMap(pointsFor);
  if (points.length === 0) return null;
  const finest = Math.min(...frames.map((frame) => h3PanLockResolutionFromMapZoom(frame.camera.zoom)));
  for (let resolution = finest; resolution >= H3_MAP_SCOPE_MIN_RESOLUTION; resolution -= 1) {
    const toCell = coordinatesToH3(resolution);
    const cells = new Set(points.map((point) => toCell(point)));
    const [cell] = cells;
    if (cells.size === 1 && cell) return compactH3CellId(cell);
  }
  return null;
}

export function scopeCellCovers(cell: string, frames: readonly MapReplayFrame[]): boolean {
  const full = expandH3CellId(cell);
  let resolution = 0;
  try {
    resolution = h3GetResolution(full);
  } catch {
    return false;
  }
  const toCell = coordinatesToH3(resolution);
  return frames.every((frame) => pointsFor(frame).every(([lat, lng]) => toCell([lat, lng]) === full));
}

function pointsFor(frame: MapReplayFrame): Array<[number, number]> {
  const [lng, lat] = frame.camera.center;
  const points: Array<[number, number]> = [[lat, lng]];
  const view = frame.viewport;
  if (view) points.push(...corners(view));
  return points;
}

function corners(view: ViewportBounds): Array<[number, number]> {
  return [
    [view.south, view.west],
    [view.south, view.east],
    [view.north, view.east],
    [view.north, view.west],
  ];
}