import type { MapCamera } from '../camera';
import type { MapRuntime } from '../map-runtime';
import type {
  MapCameraFocusOptions,
  MapSessionPorts,
  MapSessionView,
} from '../../types/map-session';
import { cloneMapCamera } from './ports/map-persist-port';

export type MapSessionContext = {
  runtime: MapRuntime;
  ports: MapSessionPorts;
  focus: MapCameraFocusOptions;
  mapId: string;
  getSavedCamera: () => MapCamera | null;
  setSavedCamera: (camera: MapCamera | null) => void;
  getHoverId: () => string | null;
  setHoverId: (id: string | null) => void;
  getReady: () => boolean;
  setReady: (ready: boolean) => void;
  getView: () => MapSessionView | null;
};

export function createMapSessionContext(input: {
  runtime: MapRuntime;
  ports: MapSessionPorts;
  focus: MapCameraFocusOptions;
  initialSavedCamera: MapCamera;
}): {
  context: MapSessionContext;
  setView: (view: MapSessionView | null) => void;
} {
  let savedCamera: MapCamera | null = cloneMapCamera(input.initialSavedCamera);
  let hoverId: string | null = null;
  let ready = false;
  let view: MapSessionView | null = null;

  const context: MapSessionContext = {
    runtime: input.runtime,
    ports: input.ports,
    focus: input.focus,
    mapId: input.runtime.getSnapshot().id,
    getSavedCamera: () => savedCamera,
    setSavedCamera: (camera) => {
      savedCamera = camera ? cloneMapCamera(camera) : null;
    },
    getHoverId: () => hoverId,
    setHoverId: (id) => {
      hoverId = id;
    },
    getReady: () => ready,
    setReady: (value) => {
      ready = value;
    },
    getView: () => view,
  };

  return {
    context,
    setView: (next) => {
      view = next;
    },
  };
}
