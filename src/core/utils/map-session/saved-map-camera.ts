import type { MapCameraPersistPort, SavedMapCameraState } from '../../types/map-session';
import { isMapViewDirty, isSameMapCamera, type MapCamera } from '../camera';
import { cloneMapCamera } from './ports/map-persist-port';

export type SavedMapCameraRefreshOptions = {
  liveCamera?: MapCamera | null;
  /** Preserve the current saved framing when the host considers the incoming camera equivalent. */
  preserveSaved?: boolean;
};

function copy(camera: MapCamera | null | undefined): MapCamera | null {
  return camera ? cloneMapCamera(camera) : null;
}

function isPromise<T>(value: T | PromiseLike<T>): value is PromiseLike<T> {
  return value !== null && typeof value === 'object' && typeof (value as PromiseLike<T>).then === 'function';
}

export function shouldApplySavedMapCameraRefresh(
  incoming: MapCamera | null | undefined,
  saved: MapCamera | null | undefined,
  options: SavedMapCameraRefreshOptions = {},
): boolean {
  if (!incoming) return false;
  if (saved && isSameMapCamera(saved, incoming)) return false;
  if (saved && options.preserveSaved) return false;
  if (options.liveCamera && isSameMapCamera(options.liveCamera, incoming)) return false;
  return true;
}

/** Saves a camera through the host port and commits it only after a successful write. */
export function persistMapCamera(
  persist: MapCameraPersistPort | undefined,
  mapId: string,
  camera: MapCamera,
  commit: (camera: MapCamera) => void,
): Promise<MapCamera> {
  const snapshot = copy(camera)!;
  if (persist?.canSaveCamera && !persist.canSaveCamera(mapId)) {
    return Promise.reject(new Error('Saving the map position is not allowed'));
  }
  const finish = (): MapCamera => {
    commit(copy(snapshot)!);
    return copy(snapshot)!;
  };
  try {
    const result = persist?.saveCamera(mapId, copy(snapshot)!);
    if (isPromise(result)) return Promise.resolve(result).then(finish);
    return Promise.resolve(finish());
  } catch (error) {
    return Promise.reject(error);
  }
}

export function createSavedMapCamera(options: {
  mapId: string;
  persist?: MapCameraPersistPort | (() => MapCameraPersistPort | null | undefined);
  readCamera: () => MapCamera | null;
  applyCamera?: (camera: MapCamera) => void;
  initialSavedCamera?: MapCamera | null;
  onSaved?: (camera: MapCamera) => void;
  onSaveError?: (error: unknown) => void;
}) {
  let savedCamera = copy(options.initialSavedCamera);
  let camera: MapCamera | null = copy(options.initialSavedCamera);
  let saving = false;
  let generation = 0;
  const listeners = new Set<(state: SavedMapCameraState) => void>();

  const getPersist = (): MapCameraPersistPort | null | undefined =>
    typeof options.persist === 'function' ? options.persist() : options.persist;

  const getState = (): SavedMapCameraState => ({
    camera: copy(camera),
    savedCamera: copy(savedCamera),
    viewDirty: isMapViewDirty(camera, savedCamera),
    saving,
  });

  const notify = (): void => {
    const state = getState();
    for (const listener of listeners) listener(state);
  };

  const canSave = (): boolean => {
    const persist = getPersist();
    return Boolean(persist && (!persist.canSaveCamera || persist.canSaveCamera(options.mapId)));
  };

  const remember = (next: MapCamera | null): void => {
    savedCamera = copy(next);
    camera = copy(next);
    notify();
  };

  const sync = (next: MapCamera | null): void => {
    camera = copy(next);
    notify();
  };

  const save = (): Promise<MapCamera | null> => {
    const persist = getPersist();
    const live = options.readCamera();
    if (!persist || !live || !canSave()) return Promise.resolve(null);
    if (saving) return Promise.reject(new Error('The map position is already being saved'));
    const currentGeneration = generation;
    saving = true;
    notify();
    return persistMapCamera(persist, options.mapId, live, (saved) => {
      if (currentGeneration !== generation) return;
      savedCamera = copy(saved);
      camera = copy(options.readCamera() ?? saved);
      saving = false;
      notify();
      options.onSaved?.(copy(saved)!);
    }).then(
      (saved) => saved,
      (error: unknown) => {
        if (currentGeneration === generation) {
          saving = false;
          notify();
        }
        options.onSaveError?.(error);
        throw error;
      },
    );
  };

  const refresh = (
    incoming: MapCamera | null,
    refreshOptions: SavedMapCameraRefreshOptions = {},
  ): boolean => {
    const live = refreshOptions.liveCamera !== undefined
      ? refreshOptions.liveCamera
      : options.readCamera();
    if (!incoming || !shouldApplySavedMapCameraRefresh(incoming, savedCamera, {
      ...refreshOptions,
      liveCamera: live,
    })) {
      return false;
    }
    remember(incoming);
    options.applyCamera?.(copy(incoming)!);
    return true;
  };

  const restore = async (): Promise<MapCamera | null> => {
    const persist = getPersist();
    if (!persist) return null;
    const currentGeneration = generation;
    const loaded = await persist.loadCamera(options.mapId);
    if (currentGeneration !== generation) return null;
    if (loaded && !refresh(loaded)) {
      remember(loaded);
    }
    return copy(loaded);
  };

  const revert = (fallback?: MapCamera | null): MapCamera | null => {
    const target = savedCamera ?? fallback;
    if (!target) return null;
    remember(target);
    options.applyCamera?.(copy(target)!);
    return copy(target);
  };

  const reset = (): void => {
    generation += 1;
    saving = false;
    savedCamera = null;
    camera = null;
    notify();
  };

  return {
    getState,
    canSave,
    remember,
    sync,
    save,
    refresh,
    restore,
    revert,
    reset,
    subscribe(listener: (state: SavedMapCameraState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type SavedMapCamera = ReturnType<typeof createSavedMapCamera>;
