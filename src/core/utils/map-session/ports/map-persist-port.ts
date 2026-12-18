import type { MapCamera } from '../../camera';
import type { MapSelection } from '../../map-runtime';
import type { MapPersistPort } from '../../../types/map-session';

export type { MapPersistPort };

export async function resolvePortValue<T>(value: T | Promise<T>): Promise<T> {
  return await value;
}

export function cloneMapCamera(camera: MapCamera): MapCamera {
  return {
    center: [camera.center[0], camera.center[1]],
    zoom: camera.zoom,
    pitch: camera.pitch,
    bearing: camera.bearing,
    at: camera.at,
  };
}

export function cloneMapSelection(
  selection: MapSelection | null | undefined,
): MapSelection | null {
  if (!selection) return null;
  return {
    id: selection.id,
    kind: selection.kind,
    coordinates: selection.coordinates
      ? [selection.coordinates[0], selection.coordinates[1]]
      : undefined,
    properties: selection.properties ? { ...selection.properties } : undefined,
  };
}
