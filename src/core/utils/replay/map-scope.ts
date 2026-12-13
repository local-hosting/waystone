import {
  H3_MAP_SCOPE_MIN_RESOLUTION,
  compactH3CellId,
  coordinatesToH3,
  expandH3CellId,
  h3GetResolution,
  h3PanLockResolutionFromMapZoom,
  h3ToParent,
} from '@local-hosting/waystone/h3';
import type { MapReplayFrame } from '../../types/replay';
import type { ViewportBounds } from '../viewport';

/** Coarsest H3 cell that contains every place the replay shows, without padding `f`s. */
export function outerMapScopeCell(frames: readonly MapReplayFrame[]): string | null {
  const cells = frames.flatMap(frameCells);
  const cell = cells.length === 0 ? null : commonCell(cells);
  return cell ? compactH3CellId(cell) : null;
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

function frameCells(frame: MapReplayFrame): string[] {
  const resolution = h3PanLockResolutionFromMapZoom(frame.camera.zoom);
  const toCell = coordinatesToH3(resolution);
  return pointsFor(frame).map(([lat, lng]) => toCell([lat, lng]));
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

function commonCell(cells: readonly string[]): string {
  let resolution = Math.min(...cells.map((cell) => h3GetResolution(cell)));
  let current = cells.map((cell) => atResolution(cell, resolution));
  while (resolution > H3_MAP_SCOPE_MIN_RESOLUTION && new Set(current).size > 1) {
    resolution -= 1;
    current = current.map((cell) => h3ToParent(cell, resolution));
  }
  const cell = current[0];
  if (!cell) throw new Error('Replay playback encoding is invalid');
  return cell;
}

function atResolution(cell: string, resolution: number): string {
  return h3GetResolution(cell) === resolution ? cell : h3ToParent(cell, resolution);
}
