import { parseMapCameraHash, serializeMapCameraHash, type MapCamera } from '../../camera';
import type { MapUrlPort } from '../../../types/map-session';

export type { MapUrlPort };

export type MapHashLocation = {
  hash: string;
};

/** URL port that reads and writes `#map=` camera hashes on a location-like object. */
export function createHashMapUrlPort(
  location: MapHashLocation = typeof globalThis !== 'undefined' &&
  'location' in globalThis
    ? (globalThis as { location: MapHashLocation }).location
    : { hash: '' },
): MapUrlPort {
  return {
    readCamera(): MapCamera | null {
      return parseMapCameraHash(location.hash);
    },
    writeCamera(camera: MapCamera): void {
      const hash = serializeMapCameraHash(camera);
      if (hash) location.hash = hash;
    },
  };
}
