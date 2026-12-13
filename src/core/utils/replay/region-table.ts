import { compactH3CellId, coordinatesToH3, h3ToParent } from '@local-hosting/waystone/h3';
import type { MapReplayFrame } from '../../types/replay';
import { CELL_REGION } from './region-cells';

const REGION_FINE = 6;
const REGION_COARSE = 3;
const toFineCell = coordinatesToH3(REGION_FINE);
const regionKeys = new Set(Object.values(CELL_REGION));

export type MapRegion = {
  /** Country-code label, the same two letters as a domain such as `us` or `ca`. */
  country: string;
  code: string;
};

/** True when this country has a local code for that admin region. */
export function hasRegion(country: string, code: string): boolean {
  return regionKeys.has(`${country}/${code}`);
}

/** Country and region when every place in the replay sits in one local region. */
export function regionForFrames(frames: readonly MapReplayFrame[]): MapRegion | null {
  let place: MapRegion | null = null;
  for (const frame of frames) {
    for (const [lat, lng] of framePoints(frame)) {
      const region = regionAt(lat, lng);
      if (!region) return null;
      const split = region.indexOf('/');
      const next = { country: region.slice(0, split), code: region.slice(split + 1) };
      if (place && (place.country !== next.country || place.code !== next.code)) return null;
      place = next;
    }
  }
  return place;
}

/** True when every frame point resolves to this country and region code. */
export function framesUseRegion(
  country: string,
  code: string,
  frames: readonly MapReplayFrame[],
): boolean {
  const key = `${country}/${code}`;
  return frames.every((frame) => framePoints(frame).every(([lat, lng]) => regionAt(lat, lng) === key));
}

function regionAt(lat: number, lng: number): string | null {
  const fine = toFineCell([lat, lng]);
  for (let resolution = REGION_FINE; resolution >= REGION_COARSE; resolution -= 1) {
    const cell = resolution === REGION_FINE ? fine : h3ToParent(fine, resolution);
    const region = CELL_REGION[compactH3CellId(cell)];
    if (region) return region;
  }
  return null;
}

function framePoints(frame: MapReplayFrame): Array<[number, number]> {
  const [lng, lat] = frame.camera.center;
  const points: Array<[number, number]> = [[lat, lng]];
  const view = frame.viewport;
  if (!view) return points;
  points.push(
    [view.south, view.west],
    [view.south, view.east],
    [view.north, view.east],
    [view.north, view.west],
  );
  return points;
}
