/**
 * Shared map-session model types (view-model state, intents, ports, view binding).
 */

import type { MapCamera, MapCameraMotion } from '../utils/camera';
import type {
  MapDocument,
  MapLayerDocument,
  MapRuntime,
  MapSelection,
} from '../utils/map-runtime';
import type { ViewportBounds } from '../utils/viewport';

export type MapSessionState = {
  mapId: string;
  camera: MapCamera;
  savedCamera: MapCamera | null;
  viewDirty: boolean;
  viewport: ViewportBounds | null;
  hoverId: string | null;
  selection: MapSelection | null;
  layers: Record<string, MapLayerDocument>;
  theme: string;
  provider: string | undefined;
  ready: boolean;
};

export type MapPersistPort = {
  loadCamera(mapId: string): Promise<MapCamera | null> | MapCamera | null;
  saveCamera(mapId: string, camera: MapCamera): Promise<void> | void;
  loadSelection(mapId: string): Promise<MapSelection | null> | MapSelection | null;
  saveSelection(mapId: string, selection: MapSelection | null): Promise<void> | void;
  canSaveCamera?(mapId: string): boolean;
};

/** Camera storage supplied by the host, independent of any storage implementation. */
export type MapCameraPersistPort = Pick<MapPersistPort, 'loadCamera' | 'saveCamera'> & {
  canSaveCamera?(mapId: string): boolean;
};

export type SavedMapCameraState = {
  camera: MapCamera | null;
  savedCamera: MapCamera | null;
  viewDirty: boolean;
  saving: boolean;
};

export type MapSelectionPort = {
  resolve(
    id: string,
    kind?: string,
  ): Promise<MapSelection | null> | MapSelection | null;
};

export type MapUrlPort = {
  readCamera(): MapCamera | null;
  writeCamera(camera: MapCamera): void;
};

export type MapSessionPorts = {
  persist?: MapPersistPort;
  selection?: MapSelectionPort;
  url?: MapUrlPort;
};

export type MapCameraFocusOptions = {
  zoom?: number;
  pitch?: number;
  bearing?: number;
  immediate?: boolean;
};

export type MapSessionIntent =
  | {
      type: 'camera.move';
      camera: MapCamera;
      immediate?: boolean;
      duration?: number;
      easing?: MapCameraMotion;
    }
  | { type: 'camera.sync'; camera: MapCamera; viewport?: ViewportBounds | null }
  | { type: 'camera.save' }
  | { type: 'camera.revert' }
  | {
      type: 'camera.focus';
      coordinates: [number, number];
      options?: MapCameraFocusOptions;
    }
  | { type: 'camera.restore' }
  | { type: 'selection.hover'; id: string | null }
  | {
      type: 'selection.select';
      id: string;
      kind?: string;
      coordinates?: [number, number];
      properties?: Record<string, unknown>;
    }
  | { type: 'selection.clear' }
  | { type: 'selection.restore' }
  | { type: 'layer.setVisibility'; id: string; visible: boolean }
  | { type: 'layer.upsert'; layer: MapLayerDocument }
  | { type: 'theme.set'; theme: string }
  | { type: 'provider.set'; provider: string }
  | { type: 'view.ready'; ready: boolean }
  | { type: 'viewport.set'; viewport: ViewportBounds | null };

export type MapSessionListener = (state: MapSessionState) => void;

export type MapSessionView = {
  applyCamera?: (
    camera: MapCamera,
    options?: { immediate?: boolean; duration?: number; easing?: MapCameraMotion },
  ) => void;
  applySelection?: (selection: MapSelection | null) => void;
  applyLayerVisibility?: (id: string, visible: boolean) => void;
  applyTheme?: (theme: string) => void;
  readCamera?: () => MapCamera | null;
  readViewport?: () => ViewportBounds | null;
  /** Halt an in-flight camera ease at the frame currently on screen. */
  stopCamera?: () => void;
};

export type CreateMapSessionOptions = {
  document: MapDocument;
  ports?: MapSessionPorts;
  focus?: MapCameraFocusOptions;
};

export type MapSession = {
  getState: () => MapSessionState;
  getRuntime: () => MapRuntime;
  readCamera: () => MapCamera | null;
  stopCamera: () => void;
  subscribe: (listener: MapSessionListener) => () => void;
  dispatch: (intent: MapSessionIntent) => Promise<MapSessionState>;
  hydrate: () => Promise<MapSessionState>;
  attachView: (view: MapSessionView) => void;
  detachView: () => void;
  dispose: () => void;
};
