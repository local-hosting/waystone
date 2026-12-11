import type { MapCamera } from '../../camera';
import type { MapSelection } from '../../map-runtime';
import type {
  MapPersistPort,
  MapSelectionPort,
  MapUrlPort,
} from '../../../types/map-session';
import { cloneMapCamera, cloneMapSelection } from './map-persist-port';

export function createMemoryMapPersistPort(
  seed: {
    cameras?: Record<string, MapCamera>;
    selections?: Record<string, MapSelection | null>;
  } = {},
): MapPersistPort & {
  cameras: Map<string, MapCamera>;
  selections: Map<string, MapSelection | null>;
} {
  const cameras = new Map<string, MapCamera>(
    Object.entries(seed.cameras ?? {}).map(([id, camera]) => [id, cloneMapCamera(camera)]),
  );
  const selections = new Map<string, MapSelection | null>(
    Object.entries(seed.selections ?? {}).map(([id, selection]) => [
      id,
      cloneMapSelection(selection),
    ]),
  );

  return {
    cameras,
    selections,
    loadCamera(mapId) {
      const camera = cameras.get(mapId);
      return camera ? cloneMapCamera(camera) : null;
    },
    saveCamera(mapId, camera) {
      cameras.set(mapId, cloneMapCamera(camera));
    },
    loadSelection(mapId) {
      if (!selections.has(mapId)) return null;
      return cloneMapSelection(selections.get(mapId) ?? null);
    },
    saveSelection(mapId, selection) {
      selections.set(mapId, cloneMapSelection(selection));
    },
  };
}

export function createMemoryMapSelectionPort(
  resolve?: MapSelectionPort['resolve'],
): MapSelectionPort {
  return {
    resolve(id, kind) {
      if (resolve) return resolve(id, kind);
      return { id, kind };
    },
  };
}

export function createMemoryMapUrlPort(initial: MapCamera | null = null): MapUrlPort & {
  camera: MapCamera | null;
} {
  const port = {
    camera: initial ? cloneMapCamera(initial) : null,
    readCamera() {
      return port.camera ? cloneMapCamera(port.camera) : null;
    },
    writeCamera(camera: MapCamera) {
      port.camera = cloneMapCamera(camera);
    },
  };
  return port;
}
